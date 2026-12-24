// Tarayıcı arka planda çalışmadığı için bildirim de yok.
export async function prepareNotice(): Promise<boolean> { return false; }
export async function showNotice(_title: string, _body: string): Promise<void> {}
export async function clearNotice(): Promise<void> {}
