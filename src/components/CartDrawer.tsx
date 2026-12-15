import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  CartItem,
  CheckoutFormConfig,
  DEFAULT_CHECKOUT_FORM_CONFIG,
  FIELD_LIMITS,
  PHONE_REGEX,
  WARDS,
  getNeighbourDiscountPrice,
  normalizeKenyanPhone,
} from '../types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  villages?: string[];
  formConfig?: CheckoutFormConfig;
  hasNeighbourGiftReward?: boolean;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  isSignedIn: boolean;
  defaultName: string;
  onRequestSignIn: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    phoneNumber: string;
    deliveryWard: string;
    deliveryAddress: string;
    paymentMethod: 'mpesa' | 'cod';
  }) => Promise<string>;
}

const FREE_DELIVERY_THRESHOLD = 10000;

export function CartDrawer({
  open,
  onClose,
  items,
  villages,
  formConfig = DEFAULT_CHECKOUT_FORM_CONFIG,
  hasNeighbourGiftReward = false,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  isSignedIn,
  defaultName,
  onRequestSignIn,
  onPlaceOrder,
}: CartDrawerProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [customerName, setCustomerName] = useState(defaultName);
  const [phoneInput, setPhoneInput] = useState('');
  const [deliveryWard, setDeliveryWard] = useState<string>(villageOptions[0]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'cod'>('mpesa');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrderNo, setConfirmedOrderNo] = useState<string | null>(null);

  if (!open) return null;

  const fullPriceSubtotal = items.reduce((sum, item) => sum + item.product.priceKes * item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) =>
      sum + getNeighbourDiscountPrice(item.product.priceKes, hasNeighbourGiftReward) * item.quantity,
    0,
  );
  const discountSaved = Math.max(0, fullPriceSubtotal - subtotal);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 350;
  const totalKes = subtotal + deliveryFee;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSignedIn) {
      onClose();
      onRequestSignIn();
      return;
    }

    const name = (customerName || defaultName).trim();
    const phone = normalizeKenyanPhone(phoneInput);
    const address = deliveryAddress.trim();

    if (name.length < 2 || name.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Please enter the name of the person receiving the duvet.');
      return;
    }
    if (!PHONE_REGEX.test(phone)) {
      setErrorMsg('Please enter a valid phone number (for example 0712345678).');
      return;
    }
    if (address.length < FIELD_LIMITS.addressMin || address.length > FIELD_LIMITS.addressMax) {
      setErrorMsg('Please enter where we should deliver (estate, stage, or landmark).');
      return;
    }

    setSubmitting(true);
    try {
      const orderNo = await onPlaceOrder({
        customerName: name,
        phoneNumber: phone,
        deliveryWard,
        deliveryAddress: address,
        paymentMethod,
      });
      setConfirmedOrderNo(orderNo);
      onClearCart();
      setDeliveryAddress('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={formConfig.drawerTitle}
        className="w-full max-w-md bg-white text-neutral-950 h-full flex flex-col justify-between shadow-2xl border-l border-neutral-200 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#D91E2A]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">{formConfig.drawerTitle}</h2>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => {
              setConfirmedOrderNo(null);
              onClose();
            }}
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrderNo ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-neutral-950">
                Order Received
              </h3>
              <p className="font-mono text-sm font-bold text-emerald-800">
                Order #{confirmedOrderNo}
              </p>
              <p className="text-sm text-neutral-700 leading-relaxed">
                We are packing your duvets for delivery to {deliveryWard}. You can check delivery
                updates anytime in your Account page.
              </p>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrderNo(null);
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-neutral-950 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Back to Website
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-neutral-300 mx-auto" aria-hidden="true" />
              <p className="font-display font-bold text-lg text-neutral-900">Your bag is empty</p>
              <p className="text-sm text-neutral-600">
                Pick any duvet from the store to place an order.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-neutral-50 border border-neutral-200 rounded-lg px-4 py-3 text-xs text-neutral-700">
                {subtotal >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="font-semibold text-emerald-700">
                    Free local delivery included with this order.
                  </span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono font-semibold text-neutral-950">
                      KES {(FREE_DELIVERY_THRESHOLD - subtotal).toLocaleString()}
                    </span>{' '}
                    more for free local delivery.
                  </span>
                )}
              </div>

              {hasNeighbourGiftReward && discountSaved > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs text-emerald-900">
                  <span className="font-bold">🤲 Neighbour Gift Reward Active:</span> Every duvet is
                  reduced by 1/4 full price (saving{' '}
                  <span className="font-mono font-bold">
                    KES {discountSaved.toLocaleString()}
                  </span>
                  ).
                </div>
              )}

              <div className="space-y-3">
                {items.map(({ product, quantity }) => {
                  const unitPrice = getNeighbourDiscountPrice(
                    product.priceKes,
                    hasNeighbourGiftReward,
                  );
                  const isDiscounted = hasNeighbourGiftReward && unitPrice < product.priceKes;
                  return (
                    <div
                      key={product.id}
                      className="flex items-start justify-between gap-3 border border-neutral-200 rounded-xl p-3.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <h4 className="font-display font-bold text-sm text-neutral-950 truncate">
                          {product.name}
                        </h4>
                        <p className="text-xs text-neutral-500">
                          {product.sizeLabel} · {product.togRating}
                        </p>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <p className="font-mono text-sm font-semibold text-neutral-950 tabular-nums">
                            KES {(unitPrice * quantity).toLocaleString()}
                          </p>
                          {isDiscounted && (
                            <span className="font-mono text-xs line-through text-neutral-400 tabular-nums">
                              KES {(product.priceKes * quantity).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => onRemoveItem(product.id)}
                        className="text-neutral-400 hover:text-[#D91E2A] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="inline-flex items-center border border-neutral-300 rounded-lg">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateQty(product.id, -1)}
                          className="p-1.5 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateQty(product.id, 1)}
                          className="p-1.5 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>

              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3.5 pt-2 border-t border-neutral-200">
                <h3 className="font-display font-bold text-sm text-neutral-950">
                  {formConfig.formTitle}
                </h3>

                <div>
                  <label htmlFor="ord-name" className="block text-xs font-medium text-neutral-700 mb-1">
                    {formConfig.nameLabel}
                  </label>
                  <input
                    id="ord-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.displayNameMax}
                    value={customerName || defaultName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={formConfig.namePlaceholder}
                    className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ord-phone" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.phoneLabel}
                    </label>
                    <input
                      id="ord-phone"
                      type="tel"
                      required
                      maxLength={16}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder={formConfig.phonePlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ord-ward" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.wardLabel}
                    </label>
                    <select
                      id="ord-ward"
                      value={deliveryWard}
                      onChange={(e) => setDeliveryWard(e.target.value)}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#D91E2A]"
                    >
                      {villageOptions.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ord-addr" className="block text-xs font-medium text-neutral-700 mb-1">
                    {formConfig.addressLabel}
                  </label>
                  <input
                    id="ord-addr"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.addressMax}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={formConfig.addressPlaceholder}
                    className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-700 mb-1.5">
                    {formConfig.paymentPrompt}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('mpesa')}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        paymentMethod === 'mpesa'
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300'
                      }`}
                    >
                      {formConfig.mpesaLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        paymentMethod === 'cod'
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300'
                      }`}
                    >
                      {formConfig.codLabel}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {items.length > 0 && !confirmedOrderNo && (
          <div className="p-6 border-t border-neutral-200 bg-neutral-50 space-y-3">
            <div className="space-y-1 text-sm">
              {discountSaved > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs font-semibold">
                  <span>Neighbour Gift Discount (1/4 Off)</span>
                  <span className="font-mono tabular-nums">
                    -KES {discountSaved.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Duvets Subtotal</span>
                <span className="font-mono tabular-nums">KES {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? 'FREE' : `KES ${deliveryFee.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base text-neutral-950 pt-1 border-t border-neutral-200">
                <span>Total</span>
                <span className="font-mono tabular-nums">KES {totalKes.toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 px-4 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {submitting
                ? 'Placing Order...'
                : isSignedIn
                  ? `${formConfig.submitButtonLabel} · KES ${totalKes.toLocaleString()}`
                  : formConfig.signInButtonLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
