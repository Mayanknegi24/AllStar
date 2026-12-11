from PIL import Image, ImageChops

def trim(im):
    # Try getting bbox based on alpha first
    if im.mode == 'RGBA':
        bbox = im.getbbox()
        if bbox:
            # Check if it actually cropped anything meaningful
            if bbox != (0, 0, im.width, im.height):
                return im.crop(bbox)
    
    # Fallback to difference method (if background is solid white/color)
    bg = Image.new(im.mode, im.size, im.getpixel((0,0)))
    diff = ImageChops.difference(im, bg)
    if im.mode == 'RGBA':
        diff = diff.convert('RGB')
    diff = ImageChops.add(diff, diff, 2.0, -100)
    bbox = diff.getbbox()
    if bbox:
        return im.crop(bbox)
    return im

try:
    im = Image.open('client/public/favicon.png')
    trimmed = trim(im)
    
    # Make it a square so the browser doesn't stretch/squish it
    width, height = trimmed.size
    size = max(width, height)
    
    # Create a new transparent square image
    square = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    
    # Paste the trimmed image into the center
    offset = ((size - width) // 2, (size - height) // 2)
    square.paste(trimmed, offset)
    
    square.save('client/public/favicon.png')
    print("Successfully cropped and squared favicon")
except Exception as e:
    print(f"Error: {e}")

