from django.urls import path
from . import views

urlpatterns = [
    path("", views.dashboard_view, name="dashboard"),
    path("register/", views.register_view, name="register"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("profile/", views.profile_view, name="profile"),
    path("profile/delete/", views.delete_account_view, name="delete_account"),

    path("maps/create/", views.create_map_view, name="create_map"),
    path("maps/<int:map_id>/", views.map_editor_view, name="map_editor"),
    path("maps/<int:map_id>/delete/", views.delete_map_view, name="delete_map"),
]