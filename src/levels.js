/* Сборка списка заданий: отобранные вручную + сгенерированные. */
window.TASKS = (window.CURATED_TASKS || []).concat(window.GENERATED_TASKS || []);
