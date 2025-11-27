const crypto = require('crypto');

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

    console.log('\nHeaders object before sorting:');
    console.log(JSON.stringify(headers, null, 2));

    // Sort headers alphabetically
    const sortedHeaders = Object.keys(headers)
      .sort()
      .reduce((acc, key) => {
        acc[key] = headers[key];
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
   * @param {Object} payload - Request payload
   * @param {string} nonce - Nonce used in original request
   * @param {string} expectedSignature - Expected signature to validate against
   */
  static validateSignature(
    merchant,
    timestamp,
    payload,
    nonce,
    expectedSignature,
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
  '1764244403',
  'd9204db7912056d2b1ec5c0fa987c342',
  '9282ca20ddb933ca3f490bba730eb532a111bba1',
  {
    action: 'BET',
    amount: 1,
    currency: 'USD',
    game_id: '019a5867-fb58-7b6f-b0b1-a14718db3085',
    is_round_closed: false,
    player_id: '8690a8c1-1e15-4724-a445-a30826f7a783',
    round_id: 'llr_1764244400481_453',
    session_id: '52d114ee-e6b5-440b-94a5-a352f7cd9f15',
    transaction_id: '019ac529-29c6-7ad2-bc8e-46d02e7ab96f',
  },
);
