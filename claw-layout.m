// Offscreen WebKit host for claw-layout.mjs. No windows, disk cache or browser profile.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

int main(int argc, const char **argv) {
  @autoreleasepool {
    if (argc != 3) return 2;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    WKWebViewConfiguration *conf = [WKWebViewConfiguration new];
    conf.websiteDataStore = [WKWebsiteDataStore nonPersistentDataStore];
    NSData *data = [[NSFileHandle fileHandleWithStandardInput] readDataToEndOfFile];
    NSString *source = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    NSRect bounds = NSMakeRect(0, 0, atoi(argv[1]), atoi(argv[2]));
    WKWebView *web = [[WKWebView alloc] initWithFrame:bounds configuration:conf];
    [web loadHTMLString:source baseURL:nil];
    __block BOOL busy = NO;
    [NSTimer scheduledTimerWithTimeInterval:0.2 repeats:YES block:^(NSTimer *timer) {
      if (busy) return;
      busy = YES;
      [web evaluateJavaScript:@"window.out" completionHandler:^(id result, NSError *error) {
        busy = NO;
        if (error || result) {
          puts([error ?: result description].UTF8String);
          exit(error ? 1 : 0);
        }
      }];
    }];
    [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:90]];
    return 1;
  }
}
