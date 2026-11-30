import type { CurrencyCode } from "@/data/types";
import { CURRENCIES } from "@/lib/constants";

/** Luhn checksum used by the demo card form. */
export function isValidLuhn(cardNumber: string) {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 12) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function cardBrand(cardNumber: string) {
  const digits = cardNumber.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^6/.test(digits)) return "RuPay";
  return "Card";
}

export function last4(cardNumber: string) {
  return cardNumber.replace(/\D/g, "").slice(-4);
}

/** Format a card number into groups of four while typing. */
export function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

export function maskCard(cardNumber: string) {
  return `•••• ${last4(cardNumber)}`;
}

export function isValidPincode(value: string) {
  return /^\d{6}$/.test(value.trim());
}

/** Static pincode serviceability check. */
export function pincodeEta(pincode: string, table: Record<string, string>) {
  if (!isValidPincode(pincode)) {
    return { serviceable: false, message: "Enter a valid 6-digit PIN code." };
  }
  const prefix = pincode.slice(0, 3);
  const eta = table[prefix];
  if (!eta) {
    return {
      serviceable: false,
      message: "We do not deliver to this PIN yet. Try 560034, 110016 or 400050.",
    };
  }
  return { serviceable: true, message: `Delivers in ${eta}. Cash on delivery available.` };
}

/** Convert a rupee input to integer paise. */
export function rupeesToPaise(value: number) {
  return Math.round(value * 100);
}

export function paiseToRupees(paise: number) {
  return Math.round(paise) / 100;
}

export function convertMoney(paise: number, currency: CurrencyCode) {
  return (paise / 100) * CURRENCIES[currency].rate;
}
