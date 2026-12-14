"use client";

import { useRef, useState, useEffect } from "react";
import Script from "next/script";

interface Props {
  planId: string;
  onSuccess?: (subscriptionId: string) => void;
}

interface PayPalActions {
  subscription: { create: (options: { plan_id: string }) => Promise<string> };
}

interface PayPalButtonOptions {
  style: Record<string, string>;
  createSubscription: (data: unknown, actions: PayPalActions) => Promise<string>;
  onApprove: (data: { subscriptionID: string }) => Promise<void>;
  onError: () => void;
  onCancel: () => void;
}

declare global {
  interface Window {
    paypal?: { Buttons: (options: PayPalButtonOptions) => { render: (el: HTMLElement) => void } };
  }
}

export function PayPalSubscriptionButton({ planId, onSuccess }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendered    = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function renderButton() {
    if (!window.paypal || !containerRef.current || rendered.current) return;
    rendered.current = true;

    window.paypal
      .Buttons({
        style: {
          shape:  "pill",
          color:  "gold",
          layout: "vertical",
          label:  "subscribe",
        },

        createSubscription: (_, actions) =>
          actions.subscription.create({ plan_id: planId }),

        onApprove: async (data) => {
          setLoading(true);
          setError(null);
          try {
            onSuccess?.(data.subscriptionID);
          } finally {
            setLoading(false);
          }
        },

        onError: () =>
          setError("Something went wrong with PayPal. Please try again."),

        onCancel: () => setError(null),
      })
      .render(containerRef.current);
  }

  // If the PayPal SDK was already loaded before this component mounted
  // (e.g. after a React Strict Mode remount or navigating back to the page),
  // onLoad will never fire again — so we try to render immediately.
  useEffect(() => {
    if (window.paypal) renderButton();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Script
        src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&vault=true&intent=subscription`}
        onLoad={renderButton}
      />

      {loading && (
        <p className="text-sm text-stone-500 text-center py-2 animate-pulse">
          Saving your subscription…
        </p>
      )}

      <div ref={containerRef} />

      {error && (
        <p className="mt-3 text-sm text-red-600 leading-relaxed">{error}</p>
      )}
    </>
  );
}
