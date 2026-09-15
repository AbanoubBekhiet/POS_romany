import re

with open('resources/js/features/units/Index.jsx', 'r') as f:
    content = f.read()

# basic string replacements
content = content.replace('categories', 'units')
content = content.replace('Categories', 'Units')
content = content.replace('category', 'unit')
content = content.replace('Category', 'Unit')
content = content.replace('التصنيفات', 'الوحدات')
content = content.replace('تصنيف', 'وحدة')
content = content.replace('التصنيف', 'الوحدة')
content = content.replace('نباتات زينة', 'كرتونة')
content = content.replace('Grid, ', '')
content = content.replace('FolderOpen', 'Scale')

# remove image fields from states
content = re.sub(r"image:\s*null,?", "", content)
content = re.sub(r"const\s*\[imagePreview,\s*setImagePreview\]\s*=\s*useState\(null\)", "", content)

# remove image handles
content = re.sub(r"const\s*handleImageChange[\s\S]*?\}", "", content)

# remove image previews and data setting for images in useEffect
content = re.sub(r"if\s*\(editingunit\.image_url\)\s*\{\s*setImagePreview\(editingunit\.image_url\)\s*\}", "", content)

# remove image sections from forms (div containing <label...>صورة الوحدة</label> ... )
content = re.sub(r"<div>\s*<label[^>]*>صورة الوحدة</label>[\s\S]*?</div>\s*\{errors\.image[\s\S]*?</div>", "", content)

with open('resources/js/features/units/Index.jsx', 'w') as f:
    f.write(content)
