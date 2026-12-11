<script setup>
import { ref } from 'vue'
// Logosímbolo institucional en letras blancas (para fondo verde oscuro), el mismo del Catálogo de Parámetros. Origen en
// public/brand/README.md. Si el archivo faltara, se muestra el
// nombre de la universidad en texto; el logosímbolo nunca se redibuja.
const missing = ref(false)
// Ruta como valor, no como literal del <template>: así la compilación no falla mientras el archivo no esté en public/brand/.
const logoUrl = '/brand/logo-uco.png'
</script>

<template>
  <img v-if="!missing" class="brand-logo" :src="logoUrl" alt="Universidad Católica de Oriente, vigilada Mineducación" @error="missing = true" />
  <div v-else class="brand-logo-fallback"><strong>UCO</strong><small>Universidad Católica de Oriente</small></div>
</template>
