import os
import urllib.request
from django.core.files import File
from django.core.management.base import BaseCommand
from products.models import Category, Product, ProductImage
from django.conf import settings

class Command(BaseCommand):
    help = 'Seeds the database with professional Zomato-style demo data'

    def handle(self, *args, **kwargs):
        self.stdout.write('Clearing existing data...')
        Category.objects.all().delete()
        Product.objects.all().delete()
        
        # Ensure media directory exists
        media_root = settings.MEDIA_ROOT
        os.makedirs(os.path.join(media_root, 'products'), exist_ok=True)
        os.makedirs(os.path.join(media_root, 'categories'), exist_ok=True)

        def save_image_from_url(model_instance, field_name, url, filename):
            try:
                self.stdout.write(f"Downloading {filename}...")
                req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req) as response:
                    import tempfile
                    with tempfile.NamedTemporaryFile(delete=False) as tmp_file:
                        tmp_file.write(response.read())
                        tmp_file.flush()
                        with open(tmp_file.name, 'rb') as f:
                            getattr(model_instance, field_name).save(filename, File(f))
            except Exception as e:
                self.stdout.write(self.style.WARNING(f"Could not download {url}: {e}"))

        # Create Categories
        pizza_cat = Category.objects.create(name='Gourmet Pizzas', description='Hand-tossed Italian classics')
        save_image_from_url(pizza_cat, 'image', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80', 'cat_pizza.jpg')
        
        burger_cat = Category.objects.create(name='Juicy Burgers', description='Thick, tender, and perfectly grilled')
        save_image_from_url(burger_cat, 'image', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', 'cat_burger.jpg')
        
        # Create Products
        p1 = Product.objects.create(category=pizza_cat, name='Margherita Supreme', description='Fresh mozzarella, basil, and san marzano tomatoes', price=12.99, is_veg=True)
        img1 = ProductImage(product=p1, is_primary=True)
        save_image_from_url(img1, 'image', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80', 'p1.jpg')
        
        p2 = Product.objects.create(category=pizza_cat, name='Pepperoni Feast', description='Double pepperoni with stringy mozzarella', price=14.99, is_veg=False)
        img2 = ProductImage(product=p2, is_primary=True)
        save_image_from_url(img2, 'image', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80', 'p2.jpg')

        p3 = Product.objects.create(category=burger_cat, name='Classic Cheeseburger', description='Angus beef patty with cheddar and secret sauce', price=9.99, is_veg=False)
        img3 = ProductImage(product=p3, is_primary=True)
        save_image_from_url(img3, 'image', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', 'p3.jpg')

        p4 = Product.objects.create(category=burger_cat, name='Crispy Veggie Burger', description='Crunchy potato and peas patty with fresh greens', price=8.99, is_veg=True)
        img4 = ProductImage(product=p4, is_primary=True)
        save_image_from_url(img4, 'image', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80', 'p4.jpg')
        
        self.stdout.write(self.style.SUCCESS('Successfully seeded Zomato demo data!'))
