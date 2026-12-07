// Order status flow: Received -> Preparing -> Ready -> Completed
// An order can be cancelled before it is ready. Completed and Cancelled are final.

const ORDER_STATUSES = ['Received', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

const ALLOWED_NEXT = {
    Received: ['Preparing', 'Cancelled'],
    Preparing: ['Ready', 'Cancelled'],
    Ready: ['Completed'],
    Completed: [],
    Cancelled: []
};

const isValidStatus = (status) => ORDER_STATUSES.includes(status);

const canChangeStatus = (currentStatus, newStatus) => {
    const allowed = ALLOWED_NEXT[currentStatus] || [];
    return allowed.includes(newStatus);
};

module.exports = {
    ORDER_STATUSES,
    ALLOWED_NEXT,
    isValidStatus,
    canChangeStatus
};
