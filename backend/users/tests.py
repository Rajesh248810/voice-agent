from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from .models import CustomUser

class UserAuthenticationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = reverse('auth_register')
        self.login_url = reverse('token_obtain_pair')
        self.user_data = {
            'phone_number': '1234567890',
            'name': 'Test User',
            'password': 'testpassword123',
            'role': 'customer'
        }

    def test_user_registration(self):
        response = self.client.post(self.register_url, self.user_data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(CustomUser.objects.count(), 1)

    def test_user_login(self):
        # Register first
        self.client.post(self.register_url, self.user_data)
        
        # Then login
        login_data = {
            'phone_number': '1234567890',
            'password': 'testpassword123'
        }
        response = self.client.post(self.login_url, login_data)
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
