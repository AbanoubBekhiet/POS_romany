const fs = require('fs');
const babel = require('@babel/core');
try {
    babel.transformFileSync('resources/js/features/products/Index.jsx', {
        presets: ['@babel/preset-react']
    });
    console.log("Syntax is OK for products/Index.jsx");
} catch (e) {
    console.error("Syntax Error in products/Index.jsx:", e.message);
}
