import type { PythonInsertionCase } from './types';

const getOrder = `def get_order(orders, order_id):
    order = orders.get(order_id)
    if order is None:
        raise LookupError(f'Order {order_id} not found')
    if order.closed:
        raise HTTPException(
            status_code=404,
            detail=order.reason,
        )
    return order`;

/** Nothing runs after a `raise`: the log goes before it, as for a `return`. */
const raiseCases: PythonInsertionCase[] = [
  {
    name: 'a variable in a raise is logged before it',
    code: getOrder,
    line: 4,
    selectedVar: 'order_id',
    logLine: 4,
    log: '        print("🚀 ~ get_order ~ order_id:", order_id)',
  },
  {
    name: 'a value in a raise over several lines is logged before it',
    code: getOrder,
    line: 8,
    selectedVar: 'order.reason',
    logLine: 6,
    log: '        print("🚀 ~ get_order ~ order.reason:", order.reason)',
  },
];

export default raiseCases;
