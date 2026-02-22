from django.urls import path
from .views import AIAgentChatView, TwilioVoiceWebhookView, OpenClawWhatsAppWebhookView

urlpatterns = [
    path('chat/', AIAgentChatView.as_view(), name='ai_chat'),
    path('twilio/voice/', TwilioVoiceWebhookView.as_view(), name='twilio_voice'),
    path('whatsapp-openclaw/', OpenClawWhatsAppWebhookView.as_view(), name='openclaw_whatsapp'),
]
