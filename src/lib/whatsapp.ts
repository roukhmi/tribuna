/** Official click-to-chat link with a prefilled message (number in international format, digits only). */
export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
