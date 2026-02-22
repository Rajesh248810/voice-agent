from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Order, Bill, Cart, CartItem, Coupon, SpecialOffer
from .serializers import OrderSerializer, BillSerializer, CartSerializer, CartItemSerializer, CouponSerializer, SpecialOfferSerializer

class IsAdminRole(permissions.BasePermission):
    """
    Allows access only to users with the 'admin' role.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'admin')


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Order.objects.all().order_by('-created_at')
        return Order.objects.filter(customer=user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(customer=self.request.user)

    def update(self, request, *args, **kwargs):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can update orders."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can update orders."}, status=status.HTTP_403_FORBIDDEN)
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if request.user.role != 'admin':
            return Response({"error": "Only admins can delete orders."}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)

class BillViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = BillSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Bill.objects.all().order_by('-generated_at')
        return Bill.objects.filter(order__customer=user).order_by('-generated_at')

class CouponViewSet(viewsets.ModelViewSet):
    serializer_class = CouponSerializer
    
    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and user.role == 'admin':
            return Coupon.objects.all()
        return Coupon.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsAdminRole()]

class SpecialOfferViewSet(viewsets.ModelViewSet):
    serializer_class = SpecialOfferSerializer
    
    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and user.role == 'admin':
            return SpecialOffer.objects.all()
        return SpecialOffer.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsAdminRole()]

class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)

    def list(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(cart)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def checkout(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        if not cart.items.exists():
            return Response({"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)
        
        payment_method = request.data.get('payment_method', 'cod')
        address_id = request.data.get('address_id')
        special_instructions = request.data.get('special_instructions', '')
        
        if not address_id:
            return Response({"error": "Delivery address is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        from users.models import Address
        try:
            delivery_address = Address.objects.get(id=address_id, user=request.user)
        except Address.DoesNotExist:
            return Response({"error": "Invalid delivery address."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Calculate totals
        subtotal = sum(item.total_price for item in cart.items.all())
        discount = 0
        
        if cart.coupon and cart.coupon.is_active:
            discount = (subtotal * cart.coupon.discount_percentage) / 100
            if cart.coupon.max_discount_amount and discount > cart.coupon.max_discount_amount:
                discount = cart.coupon.max_discount_amount
                
        total_amount = subtotal - discount
        
        # Create Order
        order = Order.objects.create(
            customer=request.user,
            status='pending',
            source_channel='Web',
            special_instructions=special_instructions,
            payment_method=payment_method,
            payment_status='pending' if payment_method == 'razorpay' else 'pending',
            delivery_address=delivery_address,
            applied_coupon=cart.coupon
        )
        
        # Transfer CartItems to OrderItems
        from .models import OrderItem, Bill
        for item in cart.items.all():
            OrderItem.objects.create(
                order=order,
                product=item.product,
                item_name=item.product.name,
                quantity=item.quantity,
                price_per_unit=item.product.price,
                selected_customizations=item.selected_customizations
            )
            
        # Create Bill
        Bill.objects.create(order=order, total_amount=total_amount)
        
        # Clear Cart
        cart.items.all().delete()
        cart.coupon = None
        cart.save()
        
        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user)

    def perform_create(self, serializer):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        serializer.save(cart=cart)
