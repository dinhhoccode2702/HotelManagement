export function getCurrencySymbol(currency: string): string {
  switch (currency.toUpperCase()) {
    case 'USD':
      return '$';
    case 'EUR':
      return '€';
    default:
      return '₫';
  }
}

export function formatMoney(amount: number, currency = 'VND', decimals = 1): string {
  const cur = currency.toUpperCase();
  const sym = getCurrencySymbol(cur);
  if (cur === 'VND') {
    return `${Math.round(amount).toLocaleString('vi-VN')} ${sym}`;
  }
  return `${amount.toLocaleString('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${sym}`;
}

/**
 * Định dạng hiển thị nhãn giá sang trọng kiểu Victoria ("VND 1.960.317").
 */
export function formatVndLabel(amount: number, currency = 'VND'): string {
  const cur = currency.toUpperCase();
  if (cur === 'VND') {
    return `VND ${Math.round(amount).toLocaleString('vi-VN')}`;
  }
  return `${cur} ${amount.toLocaleString('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}`;
}

/**
 * Định dạng rút gọn cho trục Y của biểu đồ (ví dụ: "3,8tr" thay vì "3.800.000").
 */
export function formatShortMoney(amount: number, currency = 'VND'): string {
  const cur = currency.toUpperCase();
  if (cur === 'VND') {
    if (Math.abs(amount) >= 1_000_000) {
      const m = amount / 1_000_000;
      return `${m.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
    }
    if (Math.abs(amount) >= 1_000) {
      return `${Math.round(amount / 1_000)}k`;
    }
    return `${Math.round(amount)}`;
  }
  return `${Math.round(amount)}${getCurrencySymbol(cur)}`;
}
