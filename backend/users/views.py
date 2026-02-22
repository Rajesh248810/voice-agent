from django.shortcuts import render
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import CustomUser, Wallet, GiftCard, Address
from .serializers import UserSerializer, RegisterSerializer, CustomTokenObtainPairSerializer, WalletSerializer, GiftCardSerializer, AddressSerializer


class WalletView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wallet, created = Wallet.objects.get_or_create(user=request.user)
        serializer = WalletSerializer(wallet)
        return Response(serializer.data)

class RedeemGiftCardView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        code = request.data.get('code')
        try:
            giftcard = GiftCard.objects.get(code=code, is_redeemed=False)
            wallet, _ = Wallet.objects.get_or_create(user=request.user)
            wallet.coins += giftcard.amount
            wallet.save()
            
            giftcard.is_redeemed = True
            giftcard.redeemed_by = request.user
            giftcard.save()
            return Response({'message': f'Successfully redeemed ₹{giftcard.amount} into wallet!', 'balance': wallet.coins})
        except GiftCard.DoesNotExist:
            return Response({'error': 'Invalid or already redeemed gift card code.'}, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(generics.CreateAPIView):
    queryset = CustomUser.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        is_default = serializer.validated_data.get('is_default', False)
        if is_default:
            Address.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        is_default = serializer.validated_data.get('is_default', False)
        if is_default:
            Address.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save()
