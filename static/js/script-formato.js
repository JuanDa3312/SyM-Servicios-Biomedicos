// Mapa para guardar el estado de inicialización y las instancias del canvas/context por tipo de formulario
const firmaState = {
    correctivo: { initialized: false, canvas: null, ctx: null, isEditing: false },
    preventivo: { initialized: false, canvas: null, ctx: null, isEditing: false }
};

// --- Función Helper para mostrar mensajes (Toast o Fallback) ---  
function showToast(message, type = 'info', duration = 1500) {
    const toast = document.getElementById('toast-message');

    if (!toast) {
        console.warn("Elemento Toast con id 'toast-message' no encontrado. Usando alert como fallback.");
        alert(message);
        return;
    }

    toast.textContent = message;
    toast.classList.remove('show', 'info', 'success', 'error');

    if (type === 'success') {
        toast.classList.add('success');
    } else if (type === 'error') {
        toast.classList.add('error');
    } else {
        toast.classList.add('info');
    }

    void toast.offsetWidth;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

// --- Función Principal para Mostrar/Ocular Formularios ---
function mostrarFormulario() {
    console.log("[DEBUG] mostrarFormulario() llamada.");
    var tipoSelect = document.getElementById("tipoMantenimiento");
    if (!tipoSelect) {
        console.warn("[DEBUG] Elemento 'tipoMantenimiento' no encontrado.");
        return;
    }
    
    var tipo = tipoSelect.value;
    var formCorrectivo = document.getElementById("formCorrectivo");
    var formPreventivo = document.getElementById("formPreventivo");
    var fotoInputElement = document.getElementById('fotoInput');
    var previewElement = document.getElementById('preview');

    if (formCorrectivo) formCorrectivo.style.display = "none";
    if (formPreventivo) formPreventivo.style.display = "none";

    if (tipo === "correctivo" && formCorrectivo) {
        console.log("[DEBUG] Mostrando formulario correctivo.");
        formCorrectivo.style.display = "block";
        
        if (fotoInputElement && previewElement && !fotoInputElement.hasAttribute('data-listener-added-correctivo')) {
            fotoInputElement.addEventListener('change', function(event) {
                if (!previewElement) return;
                previewElement.innerHTML = '';
                const files = event.target.files;
                for (let i = 0; i < files.length; i++) {
                    let reader = new FileReader();
                    reader.onload = function(e) {
                        let img = document.createElement('img');
                        img.src = e.target.result;
                        img.style.maxWidth = '500px'; img.style.maxHeight = '500px'; img.style.height = 'auto';
                        img.style.margin = '5px'; img.style.border = '1px solid #ddd';
                        img.style.borderRadius = '4px'; img.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                        previewElement.appendChild(img);
                    }
                    reader.readAsDataURL(files[i]);
                }
            });
            fotoInputElement.setAttribute('data-listener-added-correctivo', 'true');
        }
        
        if (!firmaState.correctivo.initialized) {
            inicializarFirma('correctivo');
        }
    } else if (tipo === "preventivo" && formPreventivo) {
        console.log("[DEBUG] Mostrando formulario preventivo.");
        formPreventivo.style.display = "block";
        
        if (!firmaState.preventivo.initialized) {
            inicializarFirma('preventivo');
        }
    }
}

// --- Función Separada para Inicializar el Canvas de la Firma ---
function inicializarFirma(tipoMantenimiento) {
    const canvasId = `firmaCanvas${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`;
    const canvas = document.getElementById(canvasId);

    if (!canvas || firmaState[tipoMantenimiento].initialized) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    firmaState[tipoMantenimiento].canvas = canvas;
    firmaState[tipoMantenimiento].ctx = ctx;

    try {
        canvas.width = canvas.offsetWidth > 0 ? canvas.offsetWidth : 300;
        canvas.height = canvas.offsetHeight > 0 ? canvas.offsetHeight : 150;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    } catch (e) {
        canvas.width = 300; canvas.height = 150;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    let drawing = false;

    const drawingUtils = {
        getEventPos: function(evt) { 
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            let clientX, clientY;
            if (evt.touches && evt.touches.length > 0) {
                clientX = evt.touches[0].clientX;
                clientY = evt.touches[0].clientY;
            } else {
                clientX = evt.clientX;
                clientY = evt.clientY;
            }
            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        },
        start: function(e) { 
            if (e.type === 'touchstart') e.preventDefault();
            if (!firmaState[tipoMantenimiento].isEditing) return;
            drawing = true;
            const pos = this.getEventPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            canvas.removeAttribute('data-empty');
        },
        draw: function(e) { 
            if (e.type === 'touchmove') e.preventDefault();
            if (!drawing || !firmaState[tipoMantenimiento].isEditing) return;
            const pos = this.getEventPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        },
        stop: function() { 
            if (!drawing) return;
            drawing = false;
            ctx.beginPath();
        }
    };

    canvas.addEventListener('mousedown', drawingUtils.start.bind(drawingUtils));
    canvas.addEventListener('mousemove', drawingUtils.draw.bind(drawingUtils));
    canvas.addEventListener('mouseup', drawingUtils.stop.bind(drawingUtils));
    canvas.addEventListener('mouseleave', drawingUtils.stop.bind(drawingUtils));
    canvas.addEventListener('touchstart', drawingUtils.start.bind(drawingUtils), { passive: false });
    canvas.addEventListener('touchmove', drawingUtils.draw.bind(drawingUtils), { passive: false });
    canvas.addEventListener('touchend', drawingUtils.stop.bind(drawingUtils));

    firmaState[tipoMantenimiento].initialized = true;
    clearSignature(tipoMantenimiento);
}

// --- Funciones para los botones de Firma ---
window.startSignature = function(tipoMantenimiento) {
    const state = firmaState[tipoMantenimiento];
    if (!state || !state.canvas || !state.ctx) return;
    state.isEditing = true;
    document.getElementById(`clearButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    document.getElementById(`saveButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    document.getElementById(`editButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`startButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`message${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).textContent = 'Dibuje su firma en el recuadro...';
    state.canvas.setAttribute('data-empty', 'true');
};

window.clearSignature = function(tipoMantenimiento) {
    const state = firmaState[tipoMantenimiento];
    if (!state || !state.canvas || !state.ctx) return;
    state.ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
    document.getElementById(`message${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).textContent = 'Firma borrada. Presione "Anexar Firma" para iniciar.';
    state.isEditing = false;
    document.getElementById(`clearButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`saveButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`editButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`startButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    state.canvas.setAttribute('data-empty', 'true');
};

window.saveSignature = function(tipoMantenimiento) {
    const state = firmaState[tipoMantenimiento];
    if (!state || !state.canvas || !state.ctx) return;
    state.isEditing = false;
    document.getElementById(`editButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    document.getElementById(`saveButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    const blank = document.createElement('canvas');
    blank.width = state.canvas.width; blank.height = state.canvas.height;
    if (state.canvas.toDataURL() !== blank.toDataURL()) {
        state.canvas.removeAttribute('data-empty');
        document.getElementById(`message${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).textContent = 'Firma guardada. Presione "Editar" para modificar.';
    } else {
        document.getElementById(`message${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).textContent = 'Firma guardada (vacía). Presione "Editar" para modificar.';
        state.canvas.setAttribute('data-empty', 'true');
    }
};

window.enableEditing = function(tipoMantenimiento) {
    const state = firmaState[tipoMantenimiento];
    if (!state || !state.canvas || !state.ctx) return;
    state.isEditing = true;
    document.getElementById(`editButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = true;
    document.getElementById(`saveButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    document.getElementById(`clearButton${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).disabled = false;
    document.getElementById(`message${tipoMantenimiento.charAt(0).toUpperCase() + tipoMantenimiento.slice(1)}`).textContent = 'Modo de edición activado.';
};

// --- Función Principal: Generar PDF y Subir a Drive (Adaptativa PC / Móvil) ---
async function generarYSubirPdfADrive(formId, folderIdDesdeHtml, statusElementId) {
    console.log(`[FormatoJS][PDF] Iniciando para formId: ${formId}, folderId: ${folderIdDesdeHtml}`);
    const element = document.getElementById(formId);
    const botonSubir = document.querySelector(`button[onclick*="generarYSubirPdfADrive('${formId}'"]`);
    const statusDiv = statusElementId ? document.getElementById(statusElementId) : null;

    if (statusDiv) {
        statusDiv.textContent = '';
        statusDiv.className = '';
    }

    if (!element) {
        showToast('Error: Formulario no encontrado para generar PDF.', 'error');
        return;
    }

    if (!folderIdDesdeHtml || folderIdDesdeHtml === 'None' || folderIdDesdeHtml === '' || String(folderIdDesdeHtml).includes('{{')) {
        const errorMsg = `Error: ID de carpeta destino para Drive no válido.`;
        console.error("[FormatoJS][PDF] " + errorMsg);
        showToast(errorMsg, 'error', 7000);
        if (statusDiv) { statusDiv.textContent = errorMsg; }
        if (botonSubir) botonSubir.disabled = false;
        return;
    }

    let tipoMantenimiento = formId.includes('Correctivo') ? 'CORRECTIVO' : 'PREVENTIVO';
    let nombreCampoEquipoNombre = formId.includes('Correctivo') ? 'equipo_nombre_corr' : 'equipo_nombre_prev';
    let nombreCampoFecha = formId.includes('Correctivo') ? 'fecha_corr' : 'fecha_prev';

    const equipoNombreInput = element.querySelector(`input[name="${nombreCampoEquipoNombre}"]`);
    const fechaInput = element.querySelector(`input[name="${nombreCampoFecha}"]`);

    if (!equipoNombreInput || !fechaInput) {
        showToast('Error: Faltan campos de nombre de equipo o fecha.', 'error');
        if (botonSubir) botonSubir.disabled = false;
        return;
    }

    let equipoNombre = equipoNombreInput.value.trim();
    let fechaValor = fechaInput.value;
    if (!equipoNombre || !fechaValor) {
        showToast('La fecha y el nombre del equipo son obligatorios.', 'error');
        if (botonSubir) botonSubir.disabled = false;
        return;
    }

    let equipoNombreLimpio = equipoNombre.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.\-]/g, '');
    if (equipoNombreLimpio.length > 50) equipoNombreLimpio = equipoNombreLimpio.substring(0, 50);
    const nombreArchivo = `${tipoMantenimiento}-${equipoNombreLimpio}-${fechaValor}.pdf`;

    // Ocultar elementos sin impresión
    const elementsToHide = element.querySelectorAll('.no-print');
    const originalDisplayState = new Map();
    elementsToHide.forEach(el => {
        originalDisplayState.set(el, el.style.display);
        el.style.display = 'none';
    });

    const originalFormWidth = element.style.width;
    const originalMargin = element.style.margin;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // ANCHO ÓPTIMO AMPLIADO (1000px) PARA EVITAR QUE SE CORRA EL ENCABEZADO
    element.style.width = '950px';
    element.style.margin = '0 auto';

    // Solución para textareas
    const textareas = element.querySelectorAll('textarea');
    const textareaReplacements = [];

    textareas.forEach(ta => {
        const div = document.createElement('div');
        div.className = ta.className;
        div.style.cssText = window.getComputedStyle(ta).cssText;
        div.style.display = 'block';
        div.style.height = 'auto';
        div.style.minHeight = ta.style.minHeight || '100px';
        div.style.whiteSpace = 'pre-wrap';
        div.style.wordBreak = 'break-all';
        div.style.overflowWrap = 'break-word';
        div.style.background = '#fff';
        div.style.padding = '8px';
        div.style.textAlign = 'left';
        div.textContent = ta.value;

        ta.style.display = 'none';
        ta.parentNode.insertBefore(div, ta);
        textareaReplacements.push({ textarea: ta, replacement: div });
    });

    const html2canvasOptions = { 
        scale: 2, 
        logging: false, 
        useCORS: true, 
        scrollY: 0,
        windowWidth: 950, // Sincronizado a 1000px
        x: 0
    };

    const options = { 
        margin: [20, 0, 0, 0], // Márgenes laterales equilibrados de 8mm para mantener la simetría
        filename: nombreArchivo, 
        image: { type: 'jpeg', quality: 0.98 }, 
        html2canvas: html2canvasOptions,
        jsPDF: { unit: 'mm', format: [300, 520], orientation: 'portrait' }, 
        pagebreak: { mode: ['css', 'avoid-all'] }
    };
    
    if (botonSubir) botonSubir.disabled = true;
    showToast(`Generando y subiendo: ${nombreArchivo}... Por favor espere.`, 'info', 25000);

    try {
        const pdfBlob = await html2pdf().from(element).set(options).outputPdf('blob');
        
        textareaReplacements.forEach(item => {
            item.replacement.remove();
            item.textarea.style.display = '';
        });

        element.style.width = originalFormWidth; 
        element.style.margin = originalMargin;
        
        elementsToHide.forEach(el => { 
            el.style.display = originalDisplayState.get(el);
        });
        document.body.style.overflow = originalOverflow;

        const formData = new FormData();
        formData.append('pdfFile', pdfBlob, nombreArchivo);
        formData.append('fileName', nombreArchivo);
        formData.append('folderId', folderIdDesdeHtml);
        
        const response = await fetch('/upload_pdf_to_drive', { method: 'POST', body: formData });
        if (statusDiv) statusDiv.textContent = '';

        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                showToast(`¡Éxito! Archivo "${result.fileName}" subido. Redirigiendo...`, 'success', 2000);
                
                if (element && typeof element.reset === 'function') element.reset();
                const tipoSelect = document.getElementById('tipoMantenimiento');
                if(tipoSelect) tipoSelect.selectedIndex = 0;
                if (document.getElementById('formCorrectivo')) document.getElementById('formCorrectivo').style.display = 'none';
                if (document.getElementById('formPreventivo')) document.getElementById('formPreventivo').style.display = 'none';
                const previewContainer = document.getElementById('preview'); 
                if (previewContainer) previewContainer.innerHTML = ''; 
                const fotoInputEl = document.getElementById('fotoInput'); 
                if (fotoInputEl) fotoInputEl.value = ''; 
                if (firmaState.correctivo.initialized) clearSignature('correctivo');
                if (firmaState.preventivo.initialized) clearSignature('preventivo');

                const currentParams = new URLSearchParams(window.location.search);
                const empresaParaRedirect = currentParams.get('empresa');
                const entidadJsonParaRedirect = currentParams.get('entidad_json');

                if (folderIdDesdeHtml && empresaParaRedirect && entidadJsonParaRedirect) {
                    const redirectUrl = `/carpeta/${folderIdDesdeHtml}?empresa=${encodeURIComponent(empresaParaRedirect)}&entidad_json_key=${encodeURIComponent(entidadJsonParaRedirect)}`;
                    setTimeout(() => { window.location.href = redirectUrl; }, 3100);
                } else {
                    showToast("PDF subido. Recargando formulario...", 'warn', 4000);
                    setTimeout(() => { window.location.reload(); }, 4100);
                }
            } else {
                showToast(`Error al subir: ${result.error || 'Desconocido'}`, 'error', 7000);
            }
        } else {
            showToast(`Error HTTP ${response.status}`, 'error', 7000);
        }
    } catch (err) {
        showToast('Error inesperado durante la generación o envío.', 'error', 7000);
        console.error(err);
        textareaReplacements.forEach(item => {
            item.replacement.remove();
            item.textarea.style.display = '';
        });
        element.style.width = originalFormWidth;
        element.style.margin = originalMargin;
        elementsToHide.forEach(el => { el.style.display = originalDisplayState.get(el); });
        document.body.style.overflow = originalOverflow;
    } finally {
        if (botonSubir) botonSubir.disabled = false;
    }
}
// --- Listener DOMContentLoaded ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM completamente cargado y parseado.");

    // Enlazar dinámicamente el selector para asegurar que despliegue los formularios
    const tipoSelect = document.getElementById('tipoMantenimiento');
    if (tipoSelect) {
        tipoSelect.addEventListener('change', mostrarFormulario);
        // Llamar por si ya hay una opción seleccionada al recargar
        mostrarFormulario();
    }

    const menuPrincipal = document.getElementById('menuOpciones');
    const toggleMenuPrincipalButton = document.querySelector('.btn-add-inside');

    if (toggleMenuPrincipalButton && menuPrincipal) {
        toggleMenuPrincipalButton.addEventListener('click', (event) => {
            event.stopPropagation();
            menuPrincipal.classList.toggle('menu-visible');
        });

        document.addEventListener('click', (event) => {
            const registrarEquipoModal = document.getElementById('registrarEquipoModal');
            const isClickInsideModal = registrarEquipoModal && registrarEquipoModal.style.display !== 'none' && registrarEquipoModal.contains(event.target);
        
            if (!isClickInsideModal && 
                !toggleMenuPrincipalButton.contains(event.target) &&
                !menuPrincipal.contains(event.target)) {
                if (menuPrincipal.classList.contains('menu-visible')) {
                    menuPrincipal.classList.remove('menu-visible');
                }
            }
        });
    }

    const registrarEquipoModal = document.getElementById('registrarEquipoModal');
    const btnsOpenModalRegistrarEquipo = document.querySelectorAll('#btnRegistrarNuevoEquipoGlobalMenu, #btnRegistrarNuevoEquipoModalTrigger');
    const btnCloseModal = registrarEquipoModal?.querySelector('.modal-close-button');
    const btnCancelModal = registrarEquipoModal?.querySelector('.modal-cancel-button');
    const formRegistrarEquipo = document.getElementById('formRegistrarEquipo');
    
    const modalServiceNameDisplay = document.getElementById('modalServiceNameDisplay');
    const modalServiceKeyInput = document.getElementById('modalServiceKeyForJson');
    const modalParentDriveFolderIdInput = document.getElementById('modalParentDriveFolderId');
    const modalEquipoNombreInput = document.getElementById('modalEquipoNombre');
    const modalEquipoMarcaModeloInput = document.getElementById('modalEquipoMarcaModelo');
    const modalEquipoSerieInput = document.getElementById('modalEquipoSerie');
    const modalEquipoUbicacionInput = document.getElementById('modalEquipoUbicacion');
    const modalEntidadJsonInput = document.getElementById('modalEntidadJson');
    const modalEmpresaInput = document.getElementById('modalEmpresa');

    if (btnsOpenModalRegistrarEquipo.length > 0 && registrarEquipoModal) {
        btnsOpenModalRegistrarEquipo.forEach(button => {
            button.addEventListener('click', function(event) {
                event.preventDefault();
                if (menuPrincipal) menuPrincipal.classList.remove('menu-visible');

                const entidadJson = this.dataset.entidadJsonKey || this.dataset.entidadJsonKkey; 
                const empresa = this.dataset.empresa;
                let serviceNameForJson = this.dataset.currentServiceName;
                let parentDriveFolderId = this.dataset.parentFolderId;

                if (serviceNameForJson) serviceNameForJson = serviceNameForJson.trim().toUpperCase();

                if ((!serviceNameForJson || serviceNameForJson === "SERVICIO GENERAL") && !parentDriveFolderId) {
                    let promptedServiceName = prompt("Introduce el nombre del SERVICIO (ej: AMBULANCIA, QUIROFANO):");
                    if (!promptedServiceName || promptedServiceName.trim() === "") {
                        showToast("Se requiere un nombre de servicio.", 'error');
                        return;
                    }
                    serviceNameForJson = promptedServiceName.trim().toUpperCase();
                }
                
                if (modalEntidadJsonInput) modalEntidadJsonInput.value = entidadJson || '';
                if (modalEmpresaInput) modalEmpresaInput.value = empresa || '';
                if (modalServiceNameDisplay) modalServiceNameDisplay.textContent = serviceNameForJson || 'N/A';
                if (modalServiceKeyInput) modalServiceKeyInput.value = serviceNameForJson || '';
                if (modalParentDriveFolderIdInput) modalParentDriveFolderIdInput.value = parentDriveFolderId || '';
                
                if (formRegistrarEquipo) formRegistrarEquipo.reset();
                registrarEquipoModal.style.display = 'flex';
                setTimeout(() => { if (modalEquipoNombreInput) modalEquipoNombreInput.focus(); }, 100);
            });
        });
    }

    if (btnCloseModal && registrarEquipoModal) {
        btnCloseModal.addEventListener('click', () => { 
            registrarEquipoModal.style.display = 'none'; 
            if (formRegistrarEquipo) formRegistrarEquipo.reset(); 
        });
    }
    if (btnCancelModal && registrarEquipoModal) {
        btnCancelModal.addEventListener('click', () => { 
            registrarEquipoModal.style.display = 'none'; 
            if (formRegistrarEquipo) formRegistrarEquipo.reset(); 
        });
    }

    if (formRegistrarEquipo) {
        formRegistrarEquipo.addEventListener('submit', async (event) => {
            event.preventDefault();

            const nombreInputVal = modalEquipoNombreInput ? modalEquipoNombreInput.value.trim() : '';
            const serviceKeyInputVal = modalServiceKeyInput ? modalServiceKeyInput.value : '';
            const parentFolderIdInputVal = modalParentDriveFolderIdInput ? modalParentDriveFolderIdInput.value : '';
            const entidadJsonParaApi = modalEntidadJsonInput ? modalEntidadJsonInput.value : '';
            const empresaParaApi = modalEmpresaInput ? modalEmpresaInput.value : '';

            if (!nombreInputVal) { 
                showToast('El nombre del equipo es obligatorio.', 'error'); 
                if (modalEquipoNombreInput) modalEquipoNombreInput.focus(); 
                return; 
            }
            if (!serviceKeyInputVal || !entidadJsonParaApi || !parentFolderIdInputVal) { 
                showToast('Faltan datos internos de configuración para registrar el equipo.', 'error'); 
                return; 
            }

            const equipoDetails = {
                nombre: nombreInputVal.toUpperCase(),
                marca_modelo: modalEquipoMarcaModeloInput ? modalEquipoMarcaModeloInput.value.trim() : '',
                serie: modalEquipoSerieInput ? modalEquipoSerieInput.value.trim() : '',
                ubicacion: modalEquipoUbicacionInput ? modalEquipoUbicacionInput.value.trim() : '',
                servicio: serviceKeyInputVal,
                parent_folder_id: parentFolderIdInputVal,
                entidad_json: entidadJsonParaApi,
                empresa: empresaParaApi
            };

            try {
                const response = await fetch('/registrar_equipo', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(equipoDetails)
                });
                const result = await response.json();
                if (result.success) {
                    showToast('¡Equipo registrado con éxito!', 'success', 2000);
                    registrarEquipoModal.style.display = 'none';
                    setTimeout(() => { window.location.reload(); }, 2100);
                } else {
                    showToast(`Error al registrar: ${result.error || 'Desconocido'}`, 'error', 7000);
                }
            } catch (err) {
                showToast('Error de red al registrar el equipo.', 'error', 7000);
                console.error(err);
            }
        });
    }
});
