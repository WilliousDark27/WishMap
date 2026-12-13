from django.contrib import messages
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.views.decorators.http import require_POST
from django.shortcuts import get_object_or_404
from django.http import JsonResponse

from .forms import LoginForm, RegisterForm, WishMapForm, WishCardForm
from .models import GoalStep, WishCard, WishMap

import json

User = get_user_model()


@login_required
def dashboard_view(request):
    return render(request, "core/dashboard.html")


def register_view(request):
    if request.user.is_authenticated:
        return redirect("dashboard")

    form = RegisterForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        email = form.cleaned_data["email"]
        user = User.objects.create_user(
            username = email,
            email = email,
            password = form.cleaned_data["password1"],
        )
        login(request, user)
        return redirect("dashboard")

    return render(request, "core/register.html", {"form": form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect("dashboard")

    form = LoginForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        email = form.cleaned_data["email"].strip().lower()
        password = form.cleaned_data["password"]
        user = authenticate(request, username=email, password=password)
        if user is not None:
            login(request, user)
            return redirect("dashboard")
        messages.error(request, "Неверный email или пароль.")

    return render(request, "core/login.html", {"form": form})


@require_POST
def logout_view(request):
    logout(request)
    return redirect("login")


@login_required
def profile_view(request):
    return render(request, "core/profile.html")


@login_required
@require_POST
def delete_account_view(request):
    user = request.user
    logout(request)
    user.delete()
    return redirect("register")





@login_required
def dashboard_view(request):
    maps = WishMap.objects.filter(user=request.user).order_by("-updated_at")
    upcoming_steps = (
        GoalStep.objects.filter(card__wish_map__user=request.user)
        .exclude(status=GoalStep.StepStatus.DONE)
        .select_related("card", "card__wish_map")
        .order_by("due_date", "created_at")[:5]
    )
    form = WishMapForm()

    return render(
        request,
        "core/dashboard.html",
        {
            "maps": maps,
            "upcoming_steps": upcoming_steps,
            "form": form,
        },
    )


@login_required
@require_POST
def create_map_view(request):
    form = WishMapForm(request.POST, request.FILES)
    if form.is_valid():
        wish_map = form.save(commit=False)
        wish_map.user = request.user
        wish_map.save()

        if form.cleaned_data["template"] == "starter":
            WishCard.objects.bulk_create([
                WishCard(
                    wish_map = wish_map,
                    title = "Регулярный спорт",
                    category = WishCard.LifeSphere.HEALTH,
                    offset_x = 80,
                    offset_y = 80,
                ),
                WishCard(
                    wish_map = wish_map,
                    title = "Профессиональный рост",
                    category = WishCard.LifeSphere.CAREER,
                    offset_x = 360,
                    offset_y = 120,
                ),
                WishCard(
                    wish_map = wish_map,
                    title = "Путешествие мечты",
                    category = WishCard.LifeSphere.TRAVEL,
                    offset_x = 640,
                    offset_y = 80,
                ),
            ])

        return redirect("map_editor", map_id=wish_map.id)

    messages.error(request, "Проверьте корректность полей карты.")
    return redirect("dashboard")


@login_required
@require_POST
def delete_map_view(request, map_id):
    wish_map = get_object_or_404(WishMap, id=map_id, user=request.user)
    wish_map.delete()
    return redirect("dashboard")



@login_required
def map_editor_view(request, map_id):
    wish_map = get_object_or_404(WishMap, id=map_id, user=request.user)
    cards = wish_map.cards.prefetch_related("steps").all()
    return render(
        request,
        "core/map_editor.html",
        {
            "wish_map": wish_map,
            "cards": cards,
            "card_form": WishCardForm(),
        },
    )

@login_required
@require_POST
def create_card_view(request, map_id):
    wish_map = get_object_or_404(WishMap, id=map_id, user=request.user)
    form = WishCardForm(request.POST, request.FILES)
    if form.is_valid():
        card = form.save(commit=False)
        card.wish_map = wish_map
        card.z_index = wish_map.cards.count() + 1
        card.save()
    else:
        for errors in form.errors.values():
            for err in errors:
                messages.error(request, err)
    return redirect("map_editor", map_id=wish_map.id)


@login_required
@require_POST
def transform_card_view(request, card_id):
    card = get_object_or_404(WishCard, id=card_id, wish_map__user=request.user)
    data = json.loads(request.body)

    for field in ("offset_x", "offset_y", "width", "height", "rotation", "z_index"):
        if field in data:
            setattr(card, field, data[field])

    card.save(update_fields=["offset_x", "offset_y", "width", "height", "rotation", "z_index"])
    return JsonResponse({"ok": True})


@login_required
@require_POST
def delete_card_view(request, card_id):
    card = get_object_or_404(WishCard, id=card_id, wish_map__user=request.user)
    map_id = card.wish_map_id
    card.delete()
    return redirect("map_editor", map_id=map_id)