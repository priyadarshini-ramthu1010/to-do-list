"""
URL configuration for Backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
from django.views.static import serve
from django.conf import settings
import os
from . import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', lambda r: serve(r, 'index.html', document_root=os.path.join(settings.BASE_DIR, 'Frontend'))),
    path('style.css', lambda r: serve(r, 'style.css', document_root=os.path.join(settings.BASE_DIR, 'Frontend'))),
    path('script.js', lambda r: serve(r, 'script.js', document_root=os.path.join(settings.BASE_DIR, 'Frontend'))),
    path('tasks/', views.get_tasks, name='get_tasks'),
    path('tasks/add/', views.add_task, name='add_task'),
    path('tasks/update/<str:task_id>/', views.update_task, name='update_task'),
    path('tasks/delete/<str:task_id>/', views.delete_task, name='delete_task'),
    path('tasks/seed/', views.seed_tasks, name='seed_tasks'),
]
