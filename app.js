const SERVER = 'http://localhost:4242'; // update if different

function canUseApplePay() {
  return window.ApplePaySession && ApplePaySession.canMakePayments();
}

function createButton() {
  const btn = document.createElement('apple-pay-button');
  btn.setAttribute('buttonstyle', 'black');
  btn.setAttribute('type', 'plain');
  btn.style.width = '240px';
  btn.style.height = '44px';
  btn.addEventListener('click', beginApplePay);
  document.getElementById('apple-pay-container').appendChild(btn);
}

async function beginApplePay() {
  const amount = '19.99';
  const currencyCode = 'USD'; // Change to your currency
  const countryCode = 'US'; // Change to your country

  const request = {
    countryCode,
    currencyCode,
    total: { label: 'Your Shop Name', amount },
    supportedNetworks: ['visa', 'masterCard', 'amex', 'mada', 'discover'],
    merchantCapabilities: ['supports3DS'],
    requiredBillingContactFields: ['postalAddress', 'name', 'email'],
    requiredShippingContactFields: ['postalAddress', 'name', 'phone']
  };

  const session = new ApplePaySession(3, request);

  // Step 1: Merchant validation
  session.onvalidatemerchant = async (event) => {
    try {
      const res = await fetch(`${SERVER}/validate-merchant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ validationURL: event.validationURL })
      });
      const merchantSession = await res.json();
      session.completeMerchantValidation(merchantSession);
    } catch (err) {
      console.error('Merchant validation error', err);
      session.abort();
    }
  };

  // Step 2: Payment authorized → send token to server/PSP
  session.onpaymentauthorized = async (event) => {
    try {
      const paymentToken = event.payment.token; // opaque token

      const res = await fetch(`${SERVER}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: paymentToken, amount, currency: currencyCode })
      });
      const out = await res.json();

      if (out.success) {
        session.completePayment(ApplePaySession.STATUS_SUCCESS);
        alert(`Payment success! Charge: ${out.chargeId}`);
      } else {
        session.completePayment(ApplePaySession.STATUS_FAILURE);
        alert('Payment failed');
      }
    } catch (err) {
      console.error('Capture error', err);
      session.completePayment(ApplePaySession.STATUS_FAILURE);
    }
  };

  session.begin();
}

// Boot
if (canUseApplePay()) {
  createButton();
} else {
  document.getElementById('fallback').hidden = false;
}