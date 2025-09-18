import {Component, OnInit} from '@angular/core';
import {FavoriteService} from "../../../shared/services/favorite.service";
import {FavoriteType} from "../../../../types/favorite.type";
import {DefaultResponseType} from "../../../../types/default-response.type";
import {environment} from "../../../../environments/environment";
import {CartType} from "../../../../types/cart.type";
import {CartService} from "../../../shared/services/cart.service";
import {AuthService} from "../../../core/auth/auth.service";

@Component({
  selector: 'app-favorite',
  templateUrl: './favorite.component.html',
  styleUrls: ['./favorite.component.scss']
})
export class FavoriteComponent implements OnInit {

  products: FavoriteType[] = [];
  serverStaticPath: string = environment.serverStaticPath;
  cart: CartType | null = null;
  count: number = 1;
  countInCart: number = 0;

  constructor(private favoriteService: FavoriteService,
              private cartService: CartService,
              private authService: AuthService,
  ) {
  }

  ngOnInit(): void {
    if (this.authService.getIsLoggedIn()) {
      this.favoriteService.getFavorites()
        .subscribe((data: FavoriteType[] | DefaultResponseType) => {
          if ((data as DefaultResponseType).error !== undefined) {
            const error = (data as DefaultResponseType).message;
            throw new Error(error);
          }

          this.products = data as FavoriteType[];
          this.products = this.products.map(product => {
            return {
              ...product,
              selectedQuantity: 1
            };
          })

          if (this.products && this.products.length > 0) {
            this.cartService.getCart()
              .subscribe((cartData: CartType | DefaultResponseType) => {
                if ((cartData as DefaultResponseType).error !== undefined) {
                  throw new Error((cartData as DefaultResponseType).message);
                }

                this.cart = cartData as CartType;

                if (this.cart && this.cart.items.length > 0) {
                  this.products = this.products.map(product => {
                    const productInCart = this.cart?.items.find(item => item.product.id === product.id);
                    if (productInCart) {
                      product.quantity = productInCart.quantity;
                      product.selectedQuantity = productInCart.quantity;
                    }
                    return product;
                  });
                }
              });
          }
        });
    }
  }

  removeFromFavorites(id: string) {
    this.favoriteService.removeFavorite(id)
      .subscribe((data: DefaultResponseType) => {
        if (data.error) {
          //..
          throw new Error(data.message);
        }

        this.products = this.products.filter(item => item.id !== id);
      });
  }

  addToCart(product: FavoriteType): void {
    const quantity = product.selectedQuantity || 1;

    this.cartService.updateCart(product.id, quantity)
      .subscribe((data: CartType | DefaultResponseType) => {
        if ((data as DefaultResponseType).error !== undefined) {
          throw new Error((data as DefaultResponseType).message);
        }

        product.quantity = quantity;
      });
  }

  updateCount(value: number, product: FavoriteType): void {
    product.selectedQuantity = value;

    if (product.quantity) {
      this.cartService.updateCart(product.id, value)
        .subscribe((data: CartType | DefaultResponseType) => {
          if ((data as DefaultResponseType).error !== undefined) {
            throw new Error((data as DefaultResponseType).message);
          }

          const updatedItem = (data as CartType).items.find(item => item.product.id === product.id);
          if (updatedItem) {
            product.quantity = updatedItem.quantity;
          }
        });
    }
  }
}
