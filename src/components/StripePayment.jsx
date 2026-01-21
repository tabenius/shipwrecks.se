import React, { useState, useEffect } from 'react';
import { CreditCard, Check, AlertCircle, Loader } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Initialize Stripe
let stripePromise = null;

const getStripe = async () => {
  if (!stripePromise) {
    const response = await fetch(`${API_URL}/api/config`);
    const { publishableKey } = await response.json();
    stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
};

// Payment form component
const CheckoutForm = ({ amount, onSuccess, onError, currentTheme }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);
    setMessage('');

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/payment-success`,
      },
      redirect: 'if_required'
    });

    if (error) {
      setMessage(error.message);
      setProcessing(false);
      if (onError) onError(error);
    } else {
      setMessage('Payment successful!');
      setProcessing(false);
      if (onSuccess) onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      
      {message && (
        <div className={`p-3 rounded flex items-center space-x-2 ${
          message.includes('successful') 
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          {message.includes('successful') ? (
            <Check className="w-5 h-5 text-green-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-500" />
          )}
          <span className={`text-sm ${
            message.includes('successful') 
              ? 'text-green-700 dark:text-green-400' 
              : 'text-red-700 dark:text-red-400'
          }`}>
            {message}
          </span>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || processing}
        className={`w-full py-3 px-4 rounded font-medium ${currentTheme.button} text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
      >
        {processing ? (
          <>
            <Loader className="w-4 h-4 animate-spin" />
            <span>Processing...</span>
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4" />
            <span>Pay ${(amount / 100).toFixed(2)}</span>
          </>
        )}
      </button>
    </form>
  );
};

// Main payment component
const StripePayment = ({ amount = 999, description, onSuccess, onError, currentTheme }) => {
  const [clientSecret, setClientSecret] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    createPaymentIntent();
  }, [amount]);

  const createPaymentIntent = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_URL}/api/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          currency: 'usd',
          description: description || 'Shipwreck Explorer Premium'
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create payment intent');
      }

      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (err) {
      setError(err.message);
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-8 text-center`}>
        <Loader className={`w-8 h-8 mx-auto mb-4 animate-spin ${currentTheme.text}`} />
        <p className={`${currentTheme.textSecondary}`}>Loading payment form...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-6`}>
        <div className="flex items-start space-x-3 text-red-600 dark:text-red-400">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold mb-1">Payment Error</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  const appearance = {
    theme: currentTheme.bg.includes('gray-900') ? 'night' : 'stripe',
  };

  const options = {
    clientSecret,
    appearance,
  };

  return (
    <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-6`}>
      <div className="mb-6">
        <h2 className={`text-xl font-bold ${currentTheme.text} mb-2`}>
          Payment Details
        </h2>
        <p className={`text-sm ${currentTheme.textSecondary}`}>
          {description || 'Unlock premium features for your shipwreck explorer'}
        </p>
      </div>

      <Elements stripe={getStripe()} options={options}>
        <CheckoutForm 
          amount={amount} 
          onSuccess={onSuccess}
          onError={onError}
          currentTheme={currentTheme}
        />
      </Elements>
    </div>
  );
};

export default StripePayment;
