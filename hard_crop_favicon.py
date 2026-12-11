from PIL import Image

def get_tight_bbox(im, alpha_threshold=20):
    # Convert image to RGBA
    im = im.convert("RGBA")
    
    # Get width and height
    width, height = im.size
    
    # Load pixel data
    pixels = im.load()
    
    min_x = width
    min_y = height
    max_x = 0
    max_y = 0
    
    for y in range(height):
        for x in range(width):
            # Check alpha channel
            if pixels[x, y][3] > alpha_threshold:
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
                
    if min_x >= max_x or min_y >= max_y:
        return None # Empty image
        
    return (min_x, min_y, max_x + 1, max_y + 1)

try:
    # Open the originally uploaded file (to not operate on the already squared one)
    im = Image.open('C:/Users/negim/.gemini/antigravity/brain/99ed6b33-cd06-48e7-bd55-f14061c30054/.user_uploaded/media_1790007909488.png')
    
    print(f"Original size: {im.size}")
    
    # Get a much tighter bounding box ignoring faint drop shadows
    bbox = get_tight_bbox(im, alpha_threshold=25) 
    print(f"Tight bbox: {bbox}")
    
    if bbox:
        # Crop the image tightly
        trimmed = im.crop(bbox)
        
        # Make it a perfect square
        width, height = trimmed.size
        print(f"Trimmed size: {width}x{height}")
        
        size = max(width, height)
        
        # Create a new transparent square
        square = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        
        # Paste centered
        offset = ((size - width) // 2, (size - height) // 2)
        square.paste(trimmed, offset)
        
        # Save over the favicon
        square.save('client/public/favicon.png')
        print("Successfully hard-cropped and squared favicon")
    else:
        print("Could not find a valid bounding box")
        
except Exception as e:
    print(f"Error: {e}")

