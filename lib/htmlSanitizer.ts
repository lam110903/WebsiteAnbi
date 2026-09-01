/**
 * Sanitizes HTML content from contentEditable divs
 * Preserves fonts, structure, and formatting while removing only CSS variables and unnecessary styles
 */
export function sanitizeDescriptionHTML(html: string): string {
  if (!html || typeof html !== 'string') return '';

  let cleaned = html;

  // Step 1: Remove only CSS variables and border-color, keep all other styles (especially font-family)
  cleaned = cleaned.replace(/style="([^"]*)"/g, (match, styleContent) => {
    // Remove CSS variables (--c:, --d:, etc.)
    let cleanedStyle = styleContent.replace(/--[a-z0-9]+:\s*[^;]*;?/gi, '');
    // Remove border-color declarations
    cleanedStyle = cleanedStyle.replace(/border-color:\s*[^;]*;?/gi, '');
    // Remove trailing semicolons only
    cleanedStyle = cleanedStyle.trim().replace(/;+$/, '');

    if (cleanedStyle) {
      return `style="${cleanedStyle}"`;
    }
    return '';
  });

  // Step 2: Remove contenteditable and other metadata attributes
  cleaned = cleaned.replace(/\s+contenteditable="[^"]*"/g, '');
  
  // Step 3: Clean data attributes except allowed preview attributes (including Shopee product cards)
  cleaned = cleaned.replace(/\s+data-(?!src|shopee)[a-z-]*="[^"]*"/gi, '');

  // Step 4: Ensure images have proper styling
  cleaned = cleaned.replace(/<img([^>]*)>/g, (match) => {
    let imgTag = match;
    
    // Ensure alt attribute exists
    if (!imgTag.includes('alt=')) {
      if (imgTag.includes('src="')) {
        const srcMatch = imgTag.match(/src="([^"]*)"/);
        const alt = srcMatch ? srcMatch[1].split('/').pop() || 'Product image' : 'Product image';
        imgTag = imgTag.replace(/>$/, ` alt="${alt}">`);
      } else {
        imgTag = imgTag.replace(/>$/, ' alt="Product image">');
      }
    }
    
    // Ensure images have proper responsive styling
    if (!imgTag.includes('style=')) {
      imgTag = imgTag.replace(/>$/, ' style="max-width: 100%; height: auto; border-radius: 0.375rem; border: 1px solid rgb(209, 213, 219); margin: 1rem 0; display: block;">');
    } else {
      // Enhance existing style with responsive properties
      imgTag = imgTag.replace(/style="([^"]*)"/i, (styleMatch, styleContent) => {
        // Add responsive properties if not already there
        let styles = styleContent;
        if (!styles.includes('max-width')) styles += '; max-width: 100%';
        if (!styles.includes('height')) styles += '; height: auto';
        if (!styles.includes('border-radius')) styles += '; border-radius: 0.375rem';
        if (!styles.includes('display')) styles += '; display: block';
        if (!styles.includes('margin')) styles += '; margin: 1rem 0';
        return `style="${styles.replace(/;;+/g, ';').trim()}"`;
      });
    }
    
    return imgTag;
  });

  return cleaned;
}


