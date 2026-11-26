const AppBlocker = {
  isAppInstalled: async (_pkg: string) => false,
  requestNotificationPermission: async () => {},
  pickTime: async (_opts: { hour: number; minutes: number }) => ({ cancelled: false, hour: 9, minutes: 0 } as { cancelled: boolean; hour: number; minutes: number }),
  speak: async (_opts: { text: string }) => {},
  stopSpeak: async () => {},
  scheduleTodoReminder: async (_opts: object) => ({ id: 0 }),
  cancelTodoReminder: async (_opts: object) => {},
};
export default AppBlocker;
