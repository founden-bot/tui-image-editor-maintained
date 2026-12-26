import { createApp, h, ref } from "vue";
import ImageEditor from "tui-image-editor/vue";

window.heard = [];
const view = ref(null);
const app = createApp({ render: () => h(ImageEditor, { ref: view, options: { includeUI: { loadImage: { path: "/slow.png", name: "x" } }, cssMaxWidth: 600, cssMaxHeight: 400 }, onObjectAdded: (props) => window.heard.push(props.type) }) });
app.mount("#e");
window.view = () => view.value;
window.ready = () => view.value?.getInstance()?.ui._initMenuEvent;
window.unmount = () => app.unmount();
