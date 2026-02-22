import os
import subprocess
import logging
import requests
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.conf import settings
from .models import Order

logger = logging.getLogger(__name__)

# Cache original status before it gets saved
@receiver(pre_save, sender=Order)
def cache_original_status(sender, instance, **kwargs):
    if instance.pk:
        try:
            old_order = Order.objects.get(pk=instance.pk)
            instance._original_status = old_order.status
        except Order.DoesNotExist:
            instance._original_status = None
    else:
        instance._original_status = None

@receiver(post_save, sender=Order)
def trigger_auto_print_and_notify(sender, instance, created, **kwargs):
    """
    Background listener handling dual-responsibilities:
    1. Triggers system print for Kitchen when order is Confirmed/Processing.
    2. Sends WhatsApp/SMS notifications on Status transitions via OpenClaw Microservice.
    """
    # 1. KITCHEN PRINT TRIGGER
    if created or (hasattr(instance, '_original_status') and instance._original_status != 'processing' and instance.status == 'processing'):
        # Print simulated logic
        print(f"--- THERMAL PRINT SIGNAL TRIGGERED ---")
        print(f"Order #{instance.id} by {instance.customer}")
        if instance.special_instructions:
            print(f"*** ATTENTION KITCHEN *** : {instance.special_instructions}")
        print(f"Triggering hardware queue...")

    # 2. STATUS UPDATE NOTIFICATIONS
    if not created and hasattr(instance, '_original_status') and instance._original_status != instance.status:
        # Status has changed, notify customer via OpenClaw WhatsApp Service
        notify_customer_status(instance)


def notify_customer_status(order):
    """Formats and sends a WhatsApp message indicating order status change"""
    customer = order.customer
    if not customer or not customer.phone_number:
        logger.warning(f"Order #{order.id} has no valid customer phone number for notifications.")
        return

    to_number = customer.phone_number

    messages = {
        'confirmed': f"✅ Hi {customer.name}, your order #{order.id} has been confirmed!",
        'preparing': f"🍳 Good news! Our chefs are preparing your order #{order.id}.",
        'out_for_delivery': f"🛵 Hang tight! Your order #{order.id} is out for delivery.",
        'delivered': f"🎉 Enjoy your food! Order #{order.id} has been delivered. Thank you for choosing Open Claw.",
        'cancelled': f"❌ Sorry, your order #{order.id} has been cancelled. Please contact support for details."
    }

    message_body = messages.get(order.status)
    
    if message_body:
        try:
            # Hit the local OpenClaw WhatsApp Node.js Microservice
            response = requests.post(
                'http://localhost:3001/api/send-message',
                json={
                    "to_number": to_number,
                    "message": message_body
                },
                timeout=10
            )
            response.raise_for_status()
            logger.info(f"Sent OpenClaw WhatsApp status update ({order.status}) to {to_number}")
        except Exception as e:
            logger.error(f"Failed to send OpenClaw WhatsApp status update for Order #{order.id}: {e}")
