import { registerRootComponent } from 'expo';
import { createElement, useState } from 'react';
import { checkStart, Rescue } from './src/kurtarma';

const bad = checkStart();
// require: App ve ağır modüller, kurtarma ekranı gerekiyorsa hiç yüklenmez
const load = () => require('./src/App').default as () => React.JSX.Element;
function Root() {
  const [safe, setSafe] = useState(true);
  return safe && bad ? createElement(Rescue, { hata: bad.hata, onOpen: () => setSafe(false) }) : createElement(load());
}
registerRootComponent(bad ? Root : load());
