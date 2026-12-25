window.aurixPDF=import('/pdf/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.min.mjs';return m})
