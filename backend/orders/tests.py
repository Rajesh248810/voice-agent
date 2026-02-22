from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from users.models import CustomUser
from .models import Order, Bill

class OrderApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = CustomUser.objects.create_user(
            phone_number='1234567890',
            password='testpassword123',
            name='Test Customer',
            role='customer'
        )
        # Authenticate the client
        self.client.force_authenticate(user=self.user)
        self.orders_url = reverse('order-list')

    def test_create_order(self):
        order_data = {
            "source_channel": "Web",
            "items": [
                {
                    "item_name": "Pizza",
                    "quantity": 2,
                    "price_per_unit": 10.00
                },
                {
                    "item_name": "Burger",
                    "quantity": 1,
                    "price_per_unit": 5.00
                }
            ]
        }
        
        response = self.client.post(self.orders_url, order_data, format='json')
        self.assertEqual(response.status_code, 201)
        
        # Verify order creation
        self.assertEqual(Order.objects.count(), 1)
        order = Order.objects.first()
        self.assertEqual(order.customer, self.user)
        self.assertEqual(order.items.count(), 2)
        
        # Verify auto bill generation (Total should be 2*10 + 1*5 = 25)
        self.assertEqual(Bill.objects.count(), 1)
        bill = Bill.objects.first()
        self.assertEqual(bill.total_amount, 25.00)
