const babel = require('@babel/core');
const files = [
    'resources/js/features/customers/Index.jsx',
    'resources/js/features/orders/Index.jsx',
    'resources/js/features/pos/Index.jsx',
    'resources/js/features/categories/Index.jsx',
    'resources/js/features/units/Index.jsx'
];
files.forEach(f => {
    try {
        babel.transformFileSync(f, { presets: ['@babel/preset-react'] });
        console.log("Syntax is OK for", f);
    } catch (e) {
        console.error("Syntax Error in", f, ":", e.message);
    }
});
