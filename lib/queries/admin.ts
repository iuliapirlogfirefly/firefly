export type AdminPendingCounts = {
  pendingEvents: number;
  pendingBusinesses: number;
  unreadMessages: number;
  pendingDeliveries: number;
};

export async function getAdminPendingCounts(): Promise<AdminPendingCounts> {
  const { getPendingEventCount } = await import("./events");
  const { getPendingBusinessCount } = await import("./users");
  const { getUnreadContactMessageCount } = await import("./contact");
  const { getPendingDeliveryCount } = await import("./promotions");

  const [
    pendingEvents,
    pendingBusinesses,
    unreadMessages,
    pendingDeliveries,
  ] = await Promise.all([
    getPendingEventCount(),
    getPendingBusinessCount(),
    getUnreadContactMessageCount(),
    getPendingDeliveryCount(),
  ]);

  return {
    pendingEvents,
    pendingBusinesses,
    unreadMessages,
    pendingDeliveries,
  };
}
