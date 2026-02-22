from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from unittest.mock import patch
from users.models import CustomUser

class AIAgentTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = CustomUser.objects.create_user(
            phone_number='1234567890',
            password='testpassword123',
            name='Test Customer',
            role='customer'
        )
        self.client.force_authenticate(user=self.user)
        self.chat_url = reverse('ai_chat')

    @patch('ai_agent.services.requests.post')
    def test_ai_agent_reply(self, mock_post):
        # Mocking the Kimi API response
        mock_response = mock_post.return_value
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "choices": [
                {
                    "message": {
                        "content": "Sure, I have noted 2 Pizzas. <[ORDER_CONFIRMED]>"
                    }
                }
            ]
        }

        data = {
            "message": "I want two pizzas, please register my order."
        }

        response = self.client.post(self.chat_url, data, format='json')
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['reply'], "Sure, I have noted 2 Pizzas.")
        self.assertTrue(response.data['order_confirmed'])
