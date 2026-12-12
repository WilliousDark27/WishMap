from django.conf import settings
from django.db import models

# Create your models here.

class WishCardCategory(models.TextChoices):
    WORK = "work", "Работа"

class WishCard(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete = models.CASCADE,
        related_name = "cards",
    )

    title = models.CharField("Название", max_length=128)
    description = models.TextField("Описание")
    category = models.TextField(
        "Категория",
        choices = WishCardCategory.choices,
        default = WishCardCategory.WORK
    )

    offset_x = models.IntegerField("Координата X", default=0)
    offset_y = models.IntegerField("Координата Y", default=0)

