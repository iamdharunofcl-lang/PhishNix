"""
PhishNix - SVG to PNG Icon Converter
Converts phishnix-logo.svg into 4 PNG sizes for the Chrome extension.
"""

import os
import sys

# Try cairosvg first (best SVG rendering), fall back to Pillow
def convert_with_cairosvg(svg_path, output_dir, sizes):
    import cairosvg
    for size in sizes:
        output = os.path.join(output_dir, f"icon{size}.png")
        cairosvg.svg2png(
            url=svg_path,
            write_to=output,
            output_width=size,
            output_height=size
        )
        print(f"  ✅ Created {output} ({size}x{size})")

def convert_with_pillow(svg_path, output_dir, sizes):
    """Fallback: render SVG to a large PNG then resize."""
    from PIL import Image
    import io
    
    # Since Pillow can't read SVG directly, we'll create the icon programmatically
    for size in sizes:
        img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        pixels = img.load()
        
        cx, cy = size / 2, size / 2
        
        # Draw filled circle background
        for x in range(size):
            for y in range(size):
                dx, dy = x - cx, y - cy
                dist = (dx*dx + dy*dy) ** 0.5
                r = size * 0.47
                if dist <= r:
                    # Dark background
                    pixels[x, y] = (15, 15, 26, 230)
                    
                    # Shield shape check
                    nx, ny = (x - cx) / (size/2), (y - cy) / (size/2)
                    # Shield boundary
                    in_shield = (
                        ny >= -0.75 and  # top
                        abs(nx) <= 0.625 * (1 - max(0, (ny - 0.1)) * 0.8) and  # sides taper
                        ny <= 0.65 + (1 - abs(nx) * 1.5) * 0.2  # bottom curve
                    )
                    if in_shield:
                        # Purple gradient
                        t = (ny + 0.75) / 1.5
                        r_c = int(107 - t * 30)
                        g_c = int(99 - t * 20)
                        b_c = int(255 - t * 30)
                        pixels[x, y] = (r_c, g_c, b_c, 240)
        
        # Draw "P" letter using simple rendering
        from PIL import ImageDraw, ImageFont
        draw = ImageDraw.Draw(img)
        
        # Try to load a bold font
        font_size = int(size * 0.38)
        try:
            font = ImageFont.truetype("arial.ttf", font_size)
        except (OSError, IOError):
            try:
                font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
            except (OSError, IOError):
                font = ImageFont.load_default()
        
        # Center the letter P
        bbox = draw.textbbox((0, 0), "P", font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        tx = (size - tw) / 2 - bbox[0]
        ty = (size - th) / 2 - bbox[1] - size * 0.02
        draw.text((tx, ty), "P", fill=(255, 255, 255, 255), font=font)
        
        # Draw green checkmark circle (bottom-right)
        check_r = int(size * 0.11)
        check_cx = int(size * 0.77)
        check_cy = int(size * 0.77)
        for x in range(max(0, check_cx - check_r - 1), min(size, check_cx + check_r + 1)):
            for y in range(max(0, check_cy - check_r - 1), min(size, check_cy + check_r + 1)):
                if (x - check_cx)**2 + (y - check_cy)**2 <= check_r**2:
                    pixels[x, y] = (0, 214, 143, 255)
        
        output = os.path.join(output_dir, f"icon{size}.png")
        img.save(output, "PNG")
        print(f"  ✅ Created {output} ({size}x{size})")


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    svg_path = os.path.join(script_dir, "extension", "icons", "phishnix-logo.svg")
    output_dir = os.path.join(script_dir, "extension", "icons")
    sizes = [16, 32, 48, 128]
    
    print("🎨 PhishNix Icon Generator")
    print(f"   Source: {svg_path}")
    print(f"   Output: {output_dir}")
    print()
    
    if not os.path.exists(svg_path):
        print(f"❌ SVG file not found: {svg_path}")
        sys.exit(1)
    
    os.makedirs(output_dir, exist_ok=True)
    
    # Try cairosvg first
    try:
        import cairosvg
        print("Using cairosvg (best quality)...")
        convert_with_cairosvg(svg_path, output_dir, sizes)
        print("\n✅ All icons generated successfully!")
        return
    except ImportError:
        print("cairosvg not installed, trying Pillow...")
    
    # Fallback to Pillow
    try:
        from PIL import Image
        print("Using Pillow (programmatic rendering)...")
        convert_with_pillow(svg_path, output_dir, sizes)
        print("\n✅ All icons generated successfully!")
        return
    except ImportError:
        print("❌ Neither cairosvg nor Pillow is installed.")
        print("   Install one of them:")
        print("   pip install cairosvg")
        print("   pip install Pillow")
        sys.exit(1)


if __name__ == "__main__":
    main()
