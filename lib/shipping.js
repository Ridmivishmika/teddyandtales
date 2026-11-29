/**
 * TeddyandTales - USA Shipping Methods Catalog & Date Calculations
 */

export const ALL_USA_SHIPPING_METHODS = [
  {
    id: 'usps-ground',
    name: 'USPS Ground Advantage (3-5 Business Days)',
    cost: 4.99,
    freeEligible: true,
    minDays: 3,
    maxDays: 5,
    carrier: 'USPS',
    badge: 'Popular',
    description: 'Reliable ground delivery across all 50 US states',
  },
  {
    id: 'usps-priority',
    name: 'USPS Priority Mail (2-3 Business Days)',
    cost: 8.99,
    freeEligible: false,
    minDays: 2,
    maxDays: 3,
    carrier: 'USPS',
    badge: 'Fast',
    description: 'Expedited air and land transit with full tracking',
  },
  {
    id: 'fedex-2day',
    name: 'FedEx 2Day Express (2 Business Days)',
    cost: 13.99,
    freeEligible: false,
    minDays: 2,
    maxDays: 2,
    carrier: 'FedEx',
    badge: 'Express',
    description: 'Guaranteed 2-day delivery by FedEx',
  },
  {
    id: 'ups-next-day',
    name: 'UPS Next Day Air (1 Business Day)',
    cost: 22.99,
    freeEligible: false,
    minDays: 1,
    maxDays: 1,
    carrier: 'UPS',
    badge: 'Overnight',
    description: 'Next business day priority express delivery',
  },
  {
    id: 'free-standard',
    name: 'Free Standard USA Delivery',
    cost: 0.00,
    freeEligible: true,
    minDays: 5,
    maxDays: 7,
    carrier: 'USPS',
    badge: 'Economy',
    description: 'Economy standard parcel delivery',
  },
];

/**
 * Parse product's allowed shipping methods from DB fields
 * @param {string|null} shippingOptions - Raw JSON string or delimiter string
 * @param {string|null} shippingMethod - Raw fallback single/pipe method string
 * @returns {string[]} Array of shipping method display strings
 */
export function parseProductShippingMethods(shippingOptions, shippingMethod) {
  if (shippingOptions) {
    try {
      const parsed = typeof shippingOptions === 'string' ? JSON.parse(shippingOptions) : shippingOptions;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m) => {
          if (typeof m === 'object' && m !== null) {
            const costVal = parseFloat(m.cost) || 0;
            const costStr = costVal === 0 ? 'FREE' : `$${costVal.toFixed(2)}`;
            const timeStr = m.deliveryTime ? `(${m.deliveryTime})` : '';
            return `${m.name} ${timeStr} - ${costStr}`.replace(/\s+/g, ' ').trim();
          }
          return String(m).trim();
        }).filter(Boolean);
      }
    } catch (e) {
      // If not JSON, try pipe or comma split
      if (typeof shippingOptions === 'string') {
        const parts = shippingOptions.split(/[|,]/).map((s) => s.trim()).filter(Boolean);
        if (parts.length > 0) return parts;
      }
    }
  }

  if (shippingMethod) {
    const parts = String(shippingMethod).split(/[|,]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts;
    return [String(shippingMethod).trim()];
  }

  // Default to standard popular USPS options
  return [
    'Express Shipping (7-14 business days) - $48.69',
    'Free Shipping (14-21 business days) - FREE',
  ];
}

/**
 * Parses structured shipping methods for the admin editor
 * Returns: Array of { id, name, deliveryTime, cost }
 */
export function parseProductStructuredShipping(shippingOptions, shippingMethod) {
  if (shippingOptions) {
    try {
      const parsed = typeof shippingOptions === 'string' ? JSON.parse(shippingOptions) : shippingOptions;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m, idx) => {
          if (typeof m === 'object' && m !== null) {
            return {
              id: m.id || String(Date.now() + idx),
              name: m.name || 'Standard Shipping',
              deliveryTime: m.deliveryTime || '3-5 business days',
              cost: m.cost !== undefined ? (parseFloat(m.cost) || 0) : 0,
            };
          }

          // Legacy string conversion
          const str = String(m);
          const timeMatch = str.match(/\(([^)]+)\)/);
          const costMatch = str.match(/-\s*\$([0-9.]+)/);
          const isFree = str.toLowerCase().includes('free');
          const cleanName = str.replace(/\s*\([^)]*\)/g, '').replace(/\s*-\s*[^$]*\$?[0-9.]+/g, '').replace(/\s*-\s*free/gi, '').trim();

          return {
            id: String(Date.now() + idx),
            name: cleanName || 'Standard Shipping',
            deliveryTime: timeMatch ? timeMatch[1] : '3-5 business days',
            cost: costMatch ? parseFloat(costMatch[1]) : (isFree ? 0 : 4.99),
          };
        });
      }
    } catch (e) {
      // ignore
    }
  }

  if (shippingMethod) {
    const str = String(shippingMethod);
    const timeMatch = str.match(/\(([^)]+)\)/);
    const costMatch = str.match(/-\s*\$([0-9.]+)/);
    const isFree = str.toLowerCase().includes('free');
    const cleanName = str.replace(/\s*\([^)]*\)/g, '').replace(/\s*-\s*[^$]*\$?[0-9.]+/g, '').replace(/\s*-\s*free/gi, '').trim();

    return [
      {
        id: '1',
        name: cleanName || 'Standard Shipping',
        deliveryTime: timeMatch ? timeMatch[1] : '3-5 business days',
        cost: costMatch ? parseFloat(costMatch[1]) : (isFree ? 0 : 0),
      },
    ];
  }

  // Default exactly matching user format
  return [
    {
      id: '1',
      name: 'Express Shipping',
      deliveryTime: '7-14 business days',
      cost: 48.69,
    },
    {
      id: '2',
      name: 'Free Shipping',
      deliveryTime: '14-21 business days',
      cost: 0,
    },
  ];
}

/**
 * Calculate dynamic arrival date string based on handling time + transit time
 */
export function calculateArrivalRange(methodObj, handlingTimeStr) {
  let handlingDays = 1;
  const str = String(handlingTimeStr || '').toLowerCase();
  if (str.includes('same')) handlingDays = 0;
  else if (str.includes('2 - 3') || str.includes('2-3')) handlingDays = 2;
  else if (str.includes('1 - 2') || str.includes('1-2')) handlingDays = 1;
  else if (str.includes('1')) handlingDays = 1;
  else if (str.includes('5')) handlingDays = 5;
  else if (str.includes('7')) handlingDays = 7;

  const now = new Date();
  const minArrival = new Date(now);
  minArrival.setDate(minArrival.getDate() + handlingDays + (methodObj.minDays || 3));

  const maxArrival = new Date(now);
  maxArrival.setDate(maxArrival.getDate() + handlingDays + (methodObj.maxDays || 5));

  const minStr = minArrival.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const maxStr = maxArrival.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  if (minStr === maxStr) {
    return `Est. Arrival: ${minStr}`;
  }
  return `Est. Arrival: ${minStr} – ${maxStr}`;
}

/**
 * Resolves any shipping method string or object into a structured method object
 */
export function resolveShippingMethod(methodInput) {
  if (!methodInput) {
    return ALL_USA_SHIPPING_METHODS[0];
  }

  // Handle object input directly
  if (typeof methodInput === 'object' && methodInput !== null) {
    const cost = parseFloat(methodInput.cost) || 0;
    const deliveryTime = methodInput.deliveryTime || '3-5 business days';
    let minDays = 3;
    let maxDays = 5;
    const daysRange = deliveryTime.match(/(\d+)\s*-\s*(\d+)/);
    if (daysRange) {
      minDays = parseInt(daysRange[1], 10);
      maxDays = parseInt(daysRange[2], 10);
    } else {
      const singleDay = deliveryTime.match(/(\d+)/);
      if (singleDay) {
        minDays = parseInt(singleDay[1], 10);
        maxDays = parseInt(singleDay[1], 10);
      }
    }

    const formattedName = `${methodInput.name} (${deliveryTime}) - ${cost === 0 ? 'FREE' : `$${cost.toFixed(2)}`}`;
    return {
      id: 'custom-' + (methodInput.name || 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: formattedName,
      cost: cost,
      freeEligible: cost === 0,
      minDays: minDays,
      maxDays: maxDays,
      carrier: 'Custom',
      badge: cost === 0 ? 'FREE' : methodInput.name,
      description: `Delivery in ${deliveryTime}`,
      isCustom: true,
    };
  }

  const trimmed = String(methodInput).trim();
  const preset = ALL_USA_SHIPPING_METHODS.find((m) => m.name.toLowerCase() === trimmed.toLowerCase());
  if (preset) return preset;

  // Extract cost, e.g. "- $12.99" or "FREE"
  let cost = 0;
  const costMatch = trimmed.match(/-\s*\$([0-9]+(?:\.[0-9]{2})?)/);
  if (costMatch) {
    cost = parseFloat(costMatch[1]) || 0;
  } else if (trimmed.toLowerCase().includes('free')) {
    cost = 0;
  }

  // Extract days range, e.g. "(7-14 Business Days)" or "(2-3 Days)" or "(Same Day)"
  let minDays = 3;
  let maxDays = 5;
  const daysRange = trimmed.match(/(\d+)\s*-\s*(\d+)/);
  if (daysRange) {
    minDays = parseInt(daysRange[1], 10);
    maxDays = parseInt(daysRange[2], 10);
  } else {
    const singleDay = trimmed.match(/(\d+)\s*(?:Business\s*)?Days?/i);
    if (singleDay) {
      minDays = parseInt(singleDay[1], 10);
      maxDays = parseInt(singleDay[1], 10);
    } else if (trimmed.toLowerCase().includes('same day')) {
      minDays = 0;
      maxDays = 0;
    }
  }

  // Carrier detection
  let carrier = 'Custom';
  const lower = trimmed.toLowerCase();
  if (lower.includes('dhl')) carrier = 'DHL';
  else if (lower.includes('fedex')) carrier = 'FedEx';
  else if (lower.includes('ups')) carrier = 'UPS';
  else if (lower.includes('usps')) carrier = 'USPS';
  else if (lower.includes('amazon')) carrier = 'Amazon';
  else if (lower.includes('courier')) carrier = 'Courier';
  else if (lower.includes('pickup')) carrier = 'Pickup';

  return {
    id: 'custom-' + trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: trimmed,
    cost: cost,
    freeEligible: cost === 0,
    minDays: minDays,
    maxDays: maxDays,
    carrier: carrier,
    badge: cost === 0 ? 'FREE' : 'Custom',
    description: `Custom delivery option (${minDays === maxDays ? (minDays === 0 ? 'Same day delivery' : `${minDays} day`) : `${minDays}-${maxDays} business days`})`,
    isCustom: true,
  };
}

