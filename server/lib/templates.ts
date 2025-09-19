import type { Template } from "../../client/src/types/rules";

export const TEMPLATES: Template[] = [
  {
    id: 'birthday-boost',
    name: 'Birthday Month Boost',
    description: 'Triple points during customer\'s birthday month',
    icon: 'fas fa-birthday-cake',
    category: 'Customer Engagement',
    rule: {
      name: 'Birthday Month Boost',
      conditions: {
        id: 'root',
        type: 'group',
        operator: 'ALL',
        children: [
          {
            id: 'birthday-condition',
            field: 'birthday_month',
            operator: '==',
            value: true,
          }
        ]
      },
      effects: [
        {
          id: 'birthday-points',
          type: 'award_points',
          config: {
            formula: 'purchase_amount * 3 + 500'
          }
        }
      ],
      elseEffects: []
    }
  },
  {
    id: 'first-purchase-welcome',
    name: 'First Purchase Welcome',
    description: 'Special welcome bonus for new customers',
    icon: 'fas fa-gift',
    category: 'New Customer',
    rule: {
      name: 'First Purchase Welcome',
      conditions: {
        id: 'root',
        type: 'group',
        operator: 'ALL',
        children: [
          {
            id: 'first-purchase-condition',
            field: 'first_purchase_month',
            operator: '==',
            value: true,
          }
        ]
      },
      effects: [
        {
          id: 'welcome-coupon',
          type: 'create_coupon',
          config: {
            value: '₹250 off',
            codeType: 'single-use',
            validityDays: 30,
            stackability: 'stackable',
            channels: ['web', 'app', 'pos'],
            name: 'Welcome Coupon',
            description: 'Welcome discount for new customers'
          }
        }
      ],
      elseEffects: [
        {
          id: 'standard-points',
          type: 'award_points',
          config: {
            formula: 'purchase_amount * 1'
          }
        }
      ]
    }
  },
  {
    id: 'weekend-vip-bonus',
    name: 'Weekend VIP Bonus',
    description: 'Premium rewards for high-tier weekend shoppers',
    icon: 'fas fa-crown',
    category: 'VIP Program',
    rule: {
      name: 'Weekend VIP Bonus',
      conditions: {
        id: 'root',
        type: 'group',
        operator: 'ALL',
        children: [
          {
            id: 'weekend-condition',
            field: 'day_of_week',
            operator: 'IN',
            values: ['Saturday', 'Sunday']
          },
          {
            id: 'amount-condition',
            field: 'purchase_amount',
            operator: '>=',
            value: 150
          },
          {
            id: 'tier-condition',
            field: 'member_tier',
            operator: 'IN',
            values: ['Gold', 'Platinum', 'Diamond']
          },
          {
            id: 'special-occasion',
            type: 'group',
            operator: 'ANY',
            children: [
              {
                id: 'first-purchase-nested',
                field: 'first_purchase_month',
                operator: '==',
                value: true
              },
              {
                id: 'birthday-nested',
                field: 'birthday_month',
                operator: '==',
                value: true
              }
            ]
          }
        ]
      },
      effects: [
        {
          id: 'vip-points',
          type: 'award_points',
          config: {
            formula: 'purchase_amount * 3 + 500'
          }
        },
        {
          id: 'vip-coupon',
          type: 'create_coupon',
          config: {
            value: '25% off',
            codeType: 'single-use',
            validityDays: 30,
            stackability: 'stackable',
            channels: ['web', 'app', 'pos'],
            name: 'VIP Weekend Bonus',
            description: 'Special weekend discount for VIP members'
          }
        }
      ],
      elseEffects: [
        {
          id: 'standard-weekend-points',
          type: 'award_points',
          config: {
            formula: 'purchase_amount * 1'
          }
        }
      ]
    }
  },
  {
    id: 'ltv-accelerator',
    name: 'LTV Threshold Accelerator',
    description: 'Tier upgrades for high-value customers',
    icon: 'fas fa-trending-up',
    category: 'Loyalty Growth',
    rule: {
      name: 'LTV Threshold Accelerator',
      conditions: {
        id: 'root',
        type: 'group',
        operator: 'ALL',
        children: [
          {
            id: 'ltv-condition',
            field: 'lifetime_value',
            operator: '>=',
            value: 100000
          }
        ]
      },
      effects: [
        {
          id: 'tier-upgrade',
          type: 'update_tier',
          config: {
            newTier: 'Platinum'
          }
        },
        {
          id: 'ltv-bonus-points',
          type: 'award_points',
          config: {
            formula: 'max(purchase_amount * 5, 2000)'
          }
        }
      ],
      elseEffects: []
    }
  }
];

export function getTemplates(): Template[] {
  return TEMPLATES;
}

export function getTemplateById(id: string): Template | undefined {
  return TEMPLATES.find(template => template.id === id);
}
