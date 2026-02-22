from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import OrderViewSet, BillViewSet, CartViewSet, CartItemViewSet, CouponViewSet, SpecialOfferViewSet

router = DefaultRouter()
router.register(r'orders', OrderViewSet, basename='order')
router.register(r'bills', BillViewSet, basename='bill')
router.register(r'cart', CartViewSet, basename='cart')
router.register(r'cart-items', CartItemViewSet, basename='cartitem')
router.register(r'coupons', CouponViewSet, basename='coupon')
router.register(r'offers', SpecialOfferViewSet, basename='offer')

urlpatterns = [
    path('', include(router.urls)),
]
