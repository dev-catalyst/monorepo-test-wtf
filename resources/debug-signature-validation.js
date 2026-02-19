const crypto = require('node:crypto');

/**
 * Debug utility for validating HTTP webhook signature generation
 * This file helps debug signature validation issues by allowing you to:
 * - Test signature generation with different inputs
 * - Compare expected vs actual signatures
 * - Log all intermediate values in the signing process
 */

class SignatureDebugger {
  /**
   * Generate merchant signature following the same logic as the service
   * @param {Object} merchant - Merchant object with merchantId and secretKey
   * @param {string} timestamp - Timestamp as string
   * @param {Object} payload - Request payload object
   * @param {string} nonce - Optional nonce (will generate if not provided)
   */
  static getMerchantSignature(merchant, timestamp, payload, nonce = null) {
    console.log('\n=== SIGNATURE GENERATION DEBUG ===');
    console.log('Input parameters:');
    console.log('- Merchant ID:', merchant.merchantId);
    console.log('- Secret Key:', merchant.secretKey);
    console.log('- Timestamp:', timestamp);
    console.log('- Nonce:', nonce);
    console.log('- Payload:', JSON.stringify(payload, null, 2));

    // Generate nonce if not provided
    const actualNonce = nonce || crypto.randomBytes(16).toString('hex');
    console.log('- Actual Nonce used:', actualNonce);

    // Build headers object (same as Utilities.getMerchantSignature)
    const headers = {
      ...payload,
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp,
      'x-nonce': actualNonce,
    };

    // Sort headers alphabetically
    const sortedHeaders = Object.keys(headers)
      .sort((a, b) => a.localeCompare(b))
      .reduce((acc, key) => {
        acc[key] = headers[key]?.toString() || '';
        return acc;
      }, {});

    console.log('\nSorted headers:');
    console.log(JSON.stringify(sortedHeaders, null, 2));

    // Create query string
    const queryString = new URLSearchParams(sortedHeaders).toString();
    console.log('\nQuery string for signing:');
    console.log(queryString);

    // Generate signature
    const signature = crypto
      .createHmac('sha1', merchant.secretKey)
      .update(queryString)
      .digest('hex');

    console.log('\nGenerated signature:');
    console.log(signature);

    return signature;
  }

  /**
   * Validate a signature against expected value
   * @param {Object} merchant - Merchant object
   * @param {string} timestamp - Timestamp string
   * @param {string} nonce - Nonce used in original request
   * @param {string} expectedSignature - Expected signature to validate against
   * @param {Object} payload - Request payload
   */
  static validateSignature(
    merchant,
    timestamp,
    nonce,
    expectedSignature,
    payload,
  ) {
    console.log('\n=== SIGNATURE VALIDATION ===');
    console.log('Expected signature:', expectedSignature);

    const actualSignature = this.getMerchantSignature(
      merchant,
      timestamp,
      payload,
      nonce,
    );

    console.log('\nValidation result:');
    console.log('- Expected:', expectedSignature);
    console.log('- Actual:  ', actualSignature);
    console.log('- Match:   ', expectedSignature === actualSignature);

    return expectedSignature === actualSignature;
  }

  /**
   * Generate complete headers object as used in HTTP requests
   * @param {Object} merchant - Merchant object
   * @param {Object} payload - Request payload
   * @param {string} customTimestamp - Optional custom timestamp
   * @param {string} customNonce - Optional custom nonce
   */
  static generateRequestHeaders(
    merchant,
    customTimestamp = null,
    customNonce = null,
    payload,
  ) {
    const timestamp =
      customTimestamp || Math.floor(Date.now() / 1000).toString();
    const nonce = customNonce || crypto.randomBytes(16).toString('hex');

    console.log('\n=== REQUEST HEADERS GENERATION ===');

    const signature = this.getMerchantSignature(
      merchant,
      timestamp,
      payload,
      nonce,
    );

    const headers = {
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp,
      'x-nonce': nonce,
      'x-sign': signature,
    };

    console.log('\nFinal request headers:');
    console.log(JSON.stringify(headers, null, 2));

    return headers;
  }
}

module.exports = { SignatureDebugger };

SignatureDebugger.validateSignature(
  {
    merchantId: '019a96fe-a8d1-75c4-8291-8ec1419596a5',
    secretKey: '9726b72a3739814804b116536111ef62',
  },
  '1771410900',
  '8d210a9b52baced7574e0e4e34faa5c5',
  '7c46ce5d0d82eb6971d9bc7af53cd2a8fa16d46b',
  {
    action: 'BALANCE',
    currency: 'USD',
    player_id: '40c25ffc-fac1-461c-9268-26c6b8fe0e05',
    session_id: 'bab6c788-cc0e-41fa-9487-2c8962a54373',
  },
);

SignatureDebugger.validateSignature(
  {
    merchantId: '019a96fe-a8d1-75c4-8291-8ec1419596a5',
    secretKey: '9726b72a3739814804b116536111ef62',
  },
  '1771410932',
  'fc5ba814e025df7a6e9d90fa9edc4c7a',
  '79abba1ce335da341fcdc18fe0096a0012e0427f',
  {
    action: 'WIN',
    amount: 1.746549474073576,
    currency: 'USD',
    game_id: '0199044e-f4b4-7732-96c5-e7ecb6fa011b',
    is_round_closed: false,
    player_id: '40c25ffc-fac1-461c-9268-26c6b8fe0e05',
    round_id: 'gr_1771410899349_99',
    session_id: 'bab6c788-cc0e-41fa-9487-2c8962a54373',
    transaction_id: '019c7051-c234-74d0-a0bf-ce6a4a2bac91',
  },
);
