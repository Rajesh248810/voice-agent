from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import CustomUser, Wallet, GiftCard, Address

class WalletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wallet
        fields = ['coins', 'updated_at']

class GiftCardSerializer(serializers.ModelSerializer):
    class Meta:
        model = GiftCard
        fields = ['code', 'amount', 'is_redeemed']

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ('id', 'phone_number', 'name', 'role', 'is_active', 'created_at')
        read_only_fields = ('role', 'is_active', 'created_at')

class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = ['id', 'title', 'street_address', 'city', 'state', 'postal_code', 'is_default', 'created_at']
        read_only_fields = ['id', 'created_at']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = ('phone_number', 'password', 'name', 'role')
        
    def create(self, validated_data):
        # We handle role selection but enforce only valid choices
        user = CustomUser.objects.create_user(
            phone_number=validated_data['phone_number'],
            password=validated_data['password'],
            name=validated_data['name'],
            role=validated_data.get('role', 'customer')
        )
        return user

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        
        # Add custom claims to the response
        data['role'] = self.user.role
        data['phone_number'] = self.user.phone_number
        data['name'] = self.user.name
        
        return data
