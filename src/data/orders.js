export const purchases = [
  {
    id: 'PO-2045',
    item: 'Ready-mix Concrete M40',
    counterparty: 'CemXpress',
    value: '$4,450',
    status: 'In transit',
    eta: 'Arriving in 1 day',
    timeline: ['Confirmed', 'Batching', 'In transit', 'Delivered'],
    current: 2,
  },
  {
    id: 'PO-2051',
    item: 'Copper Winding Wire',
    counterparty: 'VoltCraft Metals',
    value: '$3,650',
    status: 'In production',
    eta: 'Dispatching in 3 days',
    timeline: ['Confirmed', 'In production', 'Quality check', 'Dispatch'],
    current: 1,
  },
]

export const sales = [
  { id: 'SO-3102', item: 'CNC Milling Machine', counterparty: 'AutoFab Pvt Ltd', value: '$18,500', status: 'In production', eta: 'Ships in 7 days' },
  { id: 'SO-3108', item: 'Solar Inverter 5kW', counterparty: 'VoltCraft Metals', value: '$12,300', status: 'Dispatched', eta: 'Arriving in 3 days' },
  { id: 'SO-3110', item: 'Organic Cotton Fabric', counterparty: 'Greenloom Exports', value: '$5,600', status: 'Delivered', eta: 'Delivered yesterday' },
]

