from rest_framework import serializers
from .models import Order, OrderItem, Bill, Coupon, SpecialOffer, Cart, CartItem
from products.serializers import ProductSerializer
from users.serializers import AddressSerializer

class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = '__all__'

class SpecialOfferSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpecialOffer
        fields = '__all__'

class CartItemSerializer(serializers.ModelSerializer):
    product_details = ProductSerializer(source='product', read_only=True)
    product_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'product_details', 'product_id', 'quantity', 'total_price', 'selected_customizations')
        read_only_fields = ('total_price',)

    def create(self, validated_data):
        cart = validated_data['cart']
        product_id = validated_data.pop('product_id')
        quantity = validated_data.get('quantity', 1)
        
        # Determine if it exists
        item, created = CartItem.objects.get_or_create(cart=cart, product_id=product_id)
        if not created:
            item.quantity += quantity
            item.save()
        else:
            item.quantity = quantity
            item.save()
        return item

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    coupon_details = CouponSerializer(source='coupon', read_only=True)
    
    class Meta:
        model = Cart
        fields = ('id', 'user', 'items', 'coupon', 'coupon_details', 'created_at', 'updated_at')
        read_only_fields = ('user', 'created_at', 'updated_at')

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'item_name', 'quantity', 'price_per_unit', 'total_price', 'selected_customizations')
        read_only_fields = ('total_price',)

class BillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bill
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    bill = BillSerializer(read_only=True)
    delivery_address = AddressSerializer(read_only=True)

    class Meta:
        model = Order
        fields = ('id', 'customer', 'status', 'created_at', 'updated_at', 'source_channel', 'special_instructions', 'payment_method', 'payment_status', 'applied_coupon', 'items', 'bill', 'delivery_address')
        read_only_fields = ('customer', 'created_at', 'updated_at', 'bill', 'delivery_address')
        
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        
        # Calculate total directly
        total_amount = 0
        order = Order.objects.create(**validated_data)
        
        for item_data in items_data:
            item = OrderItem.objects.create(order=order, **item_data)
            total_amount += item.total_price

        # Auto-create the bill (Pending PDF generation for later)
        Bill.objects.create(order=order, total_amount=total_amount)
        return order
