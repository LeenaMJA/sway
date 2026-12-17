#import <AppKit/AppKit.h>
int main(void) {
  @autoreleasepool {
    NSData *source = [NSData dataWithContentsOfFile:@"icon-source.svg"];
    NSImage *svg = [[NSImage alloc] initWithData:source];
    if (!svg) { NSLog(@"SVG did not render"); return 1; }
    NSBitmapImageRep *bitmap = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:nil pixelsWide:2048 pixelsHigh:2048 bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
    [NSGraphicsContext saveGraphicsState];
    [NSGraphicsContext setCurrentContext:[NSGraphicsContext graphicsContextWithBitmapImageRep:bitmap]];
    [svg drawInRect:NSMakeRect(0,0,2048,2048) fromRect:NSZeroRect operation:NSCompositingOperationCopy fraction:1];
    [NSGraphicsContext restoreGraphicsState];
    NSData *png = [bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
    return [png writeToFile:@"icon-source.png" atomically:YES]?0:1;
  }
}
