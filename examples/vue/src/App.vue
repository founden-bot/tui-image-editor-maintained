<script setup>
import { ref } from "vue";
import ImageEditor from "tui-image-editor/vue"; // was: "@toast-ui/vue-image-editor", which is for Vue 2
import "tui-image-editor/dist/tui-image-editor.css";

const editor = ref();
const saved = ref("");
const options = {
  includeUI: {
    loadImage: { path: "/screenshot.png", name: "screenshot" },
    menuBarPosition: "bottom",
    uiSize: { width: "100%", height: "640px" },
  },
  cssMaxWidth: 900,
  cssMaxHeight: 520,
};

// Zoom in first (the magnifier at the top), then save: the whole picture comes back.
// tui-image-editor 3.15 returned only the part in view, with its scroll bars drawn on it.
function save() {
  saved.value = editor.value.invoke("toDataURL");
}
</script>

<template>
  <main>
    <h1>TOAST UI Image Editor in Vue 3</h1>
    <p>Zoom in, draw something, then save. The picture below is what your app gets.</p>
    <ImageEditor ref="editor" :options="options" />
    <p><button type="button" @click="save">Save</button></p>
    <img v-if="saved" :src="saved" alt="The saved picture">
  </main>
</template>
