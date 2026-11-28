import { Heading, Text } from "react-email";
import type { CSSProperties } from "react";
import { EmailButton, EmailLayout, divider, paragraph, renderMessage } from "./email-layout.js";
import type { EmailLocale, EmailOptions } from "./email-layout.js";

interface OrderEmailProps extends EmailOptions {
  orderNumber: string;
  orderUrl?: string;
  placedAt?: Date;
  shippingMethods?: readonly string[];
}

export interface OrderConfirmationProps extends OrderEmailProps {
  placedAt: Date;
  currency: string;
  shippingAddress?: readonly string[];
  items: readonly { name: string; variant?: string; quantity: number; total: number }[];
  subtotal: number;
  shipping?: number;
  tax?: number;
  discount?: number;
  total: number;
}

export type OrderUpdateProps = OrderEmailProps & (
  | { phase: "fulfilled" | "delivered" }
  | { phase: "shipped"; trackingUrl?: string }
);

const copy = {
  en: {
    confirmation: "Order confirmed",
    confirmationIntro: "Thanks for shopping with Next Pull. Here’s your order receipt.",
    order: "Order",
    receipt: "Receipt",
    item: "Item",
    quantity: "Qty",
    amount: "Amount",
    subtotal: "Subtotal",
    shipping: "Shipping",
    shippingMethod: "Shipping method",
    shippingAddress: "Delivery address",
    tax: "Tax",
    discount: "Discount",
    total: "Order total",
    view: "View order",
    track: "Track shipment",
    fulfilled: { title: "Your order is ready to ship", intro: "We’ve packed your order and will let you know when it ships." },
    shipped: { title: "Your order has shipped", intro: "Your package is on its way." },
    delivered: { title: "Your order was delivered", intro: "Your package has been marked as delivered." },
  },
  ar: {
    confirmation: "تم تأكيد طلبك",
    confirmationIntro: "شكرًا لتسوّقك مع Next Pull. إليك إيصال طلبك.",
    order: "الطلب",
    receipt: "الإيصال",
    item: "المنتج",
    quantity: "الكمية",
    amount: "المبلغ",
    subtotal: "المجموع الفرعي",
    shipping: "الشحن",
    shippingMethod: "طريقة الشحن",
    shippingAddress: "عنوان التوصيل",
    tax: "الضريبة",
    discount: "الخصم",
    total: "إجمالي الطلب",
    view: "عرض الطلب",
    track: "تتبّع الشحنة",
    fulfilled: { title: "طلبك جاهز للشحن", intro: "جهّزنا طلبك وسنخبرك عند شحنه." },
    shipped: { title: "تم شحن طلبك", intro: "شحنتك في الطريق إليك." },
    delivered: { title: "تم تسليم طلبك", intro: "تم تسجيل شحنتك على أنها سُلّمت." },
  },
};

function orderSubject(title: string, orderNumber: string) {
  return `${title} · ${orderNumber}`;
}

function OrderReference({ locale, orderNumber, placedAt }: {
  locale: EmailLocale;
  orderNumber: string;
  placedAt?: Date;
}) {
  const date = placedAt && new Intl.DateTimeFormat(`${locale}-EG`, {
    dateStyle: "long",
    timeZone: "Africa/Cairo",
  }).format(placedAt);

  return (
    <Text style={{ ...paragraph, fontSize: 14 }}>
      {copy[locale].order} <span dir="ltr">{orderNumber}</span>
      {date && <> · {date}</>}
    </Text>
  );
}

const cell: CSSProperties = { padding: "10px 0", borderBottom: `1px solid ${divider}`, verticalAlign: "top" };

function Receipt({ order, locale }: { order: OrderConfirmationProps; locale: EmailLocale }) {
  const labels = copy[locale];
  const number = new Intl.NumberFormat(`${locale}-EG`);
  const money = new Intl.NumberFormat(`${locale}-EG`, { style: "currency", currency: order.currency });
  const start: CSSProperties["textAlign"] = locale === "ar" ? "right" : "left";
  const end: CSSProperties["textAlign"] = locale === "ar" ? "left" : "right";
  const totals = [
    [labels.subtotal, order.subtotal],
    [labels.shipping, order.shipping],
    [labels.tax, order.tax],
    [labels.discount, order.discount === undefined ? undefined : -order.discount],
  ] as const;

  return (
    <>
      <Heading as="h2" style={{ fontSize: 19, lineHeight: "26px", margin: "22px 0 4px" }}>{labels.receipt}</Heading>
      <table className="receipt" width="100%" cellPadding="0" cellSpacing="0" style={{
        borderCollapse: "collapse",
        fontSize: 14,
        lineHeight: "21px",
        textAlign: start,
        marginBottom: 22,
      }}>
        <thead>
          <tr>
            <th scope="col" style={cell}>{labels.item}</th>
            <th scope="col" style={{ ...cell, padding: "10px 8px", textAlign: "center" }}>{labels.quantity}</th>
            <th scope="col" style={{ ...cell, textAlign: end }}>{labels.amount}</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map(({ name, variant, quantity, total }, index) => (
            <tr key={index}>
              <td style={{ ...cell, overflowWrap: "anywhere" }} dir="auto">{name}{variant && variant !== name && <><br /><span dir="auto">{variant}</span></>}</td>
              <td style={{ ...cell, padding: "10px 8px", textAlign: "center" }}>{number.format(quantity)}</td>
              <td style={{ ...cell, textAlign: end }}>{money.format(total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {totals.map(([label, amount]) => amount === undefined ? null : (
            <tr key={label}>
              <th scope="row" colSpan={2} style={{ ...cell, fontWeight: 400 }}>{label}</th>
              <td style={{ ...cell, textAlign: end }}>{money.format(amount)}</td>
            </tr>
          ))}
          <tr style={{ fontSize: 17, fontWeight: 700 }}>
            <th scope="row" colSpan={2} style={{ padding: "12px 0 0" }}>{labels.total}</th>
            <td style={{ textAlign: end, padding: "12px 0 0" }}>{money.format(order.total)}</td>
          </tr>
        </tfoot>
      </table>
    </>
  );
}

function ShippingDetails({ locale, methods, address }: {
  locale: EmailLocale;
  methods?: readonly string[];
  address?: readonly string[];
}) {
  const labels = copy[locale];
  return (
    <>
      {Boolean(methods?.length) && <Text style={paragraph}>
        <strong>{labels.shippingMethod}</strong><br />
        <span dir="auto">{methods?.join(" · ")}</span>
      </Text>}
      {Boolean(address?.length) && <Text style={paragraph}>
        <strong>{labels.shippingAddress}</strong>
        {address?.map((line, index) => <span key={index}><br /><span dir="auto">{line}</span></span>)}
      </Text>}
    </>
  );
}

export function OrderConfirmation(props: OrderConfirmationProps) {
  const { locale = "en", orderNumber, orderUrl, placedAt, storefrontUrl } = props;
  const labels = copy[locale];

  return (
    <EmailLayout locale={locale} title={labels.confirmation} preview={labels.confirmationIntro} storefrontUrl={storefrontUrl}>
      <OrderReference locale={locale} orderNumber={orderNumber} placedAt={placedAt} />
      <Text style={paragraph}>{labels.confirmationIntro}</Text>
      <Receipt order={props} locale={locale} />
      <ShippingDetails locale={locale} methods={props.shippingMethods} address={props.shippingAddress} />
      {orderUrl && <EmailButton href={orderUrl}>{labels.view}</EmailButton>}
    </EmailLayout>
  );
}

export function OrderUpdate(props: OrderUpdateProps) {
  const { locale = "en", phase, orderNumber, orderUrl, storefrontUrl, placedAt } = props;
  const labels = copy[locale];
  const trackingUrl = phase === "shipped" ? props.trackingUrl : undefined;
  const actionUrl = trackingUrl ?? orderUrl;

  return (
    <EmailLayout locale={locale} title={labels[phase].title} preview={labels[phase].intro} storefrontUrl={storefrontUrl}>
      <OrderReference locale={locale} orderNumber={orderNumber} placedAt={placedAt} />
      <Text style={paragraph}>{labels[phase].intro}</Text>
      <ShippingDetails locale={locale} methods={props.shippingMethods} />
      {actionUrl && <EmailButton href={actionUrl}>{trackingUrl ? labels.track : labels.view}</EmailButton>}
    </EmailLayout>
  );
}

export function renderOrderConfirmation(props: OrderConfirmationProps) {
  const title = copy[props.locale ?? "en"].confirmation;
  return renderMessage(orderSubject(title, props.orderNumber), <OrderConfirmation {...props} />);
}

export function renderOrderUpdate(props: OrderUpdateProps) {
  const title = copy[props.locale ?? "en"][props.phase].title;
  return renderMessage(orderSubject(title, props.orderNumber), <OrderUpdate {...props} />);
}
