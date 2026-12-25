#import <Cocoa/Cocoa.h>
#import "Updates.h"

@interface GameDelegate : NSObject <NSApplicationDelegate>
@property(nonatomic, strong) NSWindow *window;
@end

@implementation GameDelegate
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
  NSMenu *bar = [NSMenu new];
  NSMenu *appMenu = [[NSMenu alloc] initWithTitle:@"Crazy Chezz"];
  [bar setSubmenu:appMenu forItem:[bar addItemWithTitle:@"Crazy Chezz" action:NULL keyEquivalent:@""]];
  [appMenu addItemWithTitle:@"Завершить «Crazy Chezz»" action:@selector(terminate:) keyEquivalent:@"q"];
  NSMenu *windowMenu = [[NSMenu alloc] initWithTitle:@"Окно"];
  [bar setSubmenu:windowMenu forItem:[bar addItemWithTitle:@"Окно" action:NULL keyEquivalent:@""]];
  [windowMenu addItemWithTitle:@"Свернуть" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
  [windowMenu addItemWithTitle:@"На весь экран" action:@selector(toggleFullScreen:) keyEquivalent:@""];
  [windowMenu addItemWithTitle:@"Закрыть" action:@selector(performClose:) keyEquivalent:@"w"];
  NSApp.mainMenu = bar;

  NSURL *gameURL = [NSBundle.mainBundle URLForResource:@"game" withExtension:@"html"];
  if (!gameURL) {
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"В приложении отсутствует game.html";
    [alert runModal];
    [NSApp terminate:nil];
    return;
  }
  NSRect rect = NSMakeRect(0, 0, 968, 680);
  NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                            NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable;
  self.window = [[NSWindow alloc] initWithContentRect:rect styleMask:style
                                            backing:NSBackingStoreBuffered defer:NO];
  self.window.releasedWhenClosed = NO;
  self.window.contentMinSize = NSMakeSize(780, 560);
  self.window.title = @"Crazy Chezz";
  WKWebViewConfiguration *config = [WKWebViewConfiguration new];
  ChezzUpdates *updates = [ChezzUpdates new];
  for (NSString *name in @[@"chezzDownload", @"chezzHash"]) {
    [config.userContentController addScriptMessageHandlerWithReply:updates
        contentWorld:WKContentWorld.pageWorld name:name];
  }
  WKWebView *view = [[WKWebView alloc] initWithFrame:rect
                                      configuration:config];
  view.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
  self.window.contentView = view;
  [view loadFileURL:gameURL allowingReadAccessToURL:gameURL];
  [self.window center];
  [self.window makeKeyAndOrderFront:nil];
  [NSApp activateIgnoringOtherApps:YES];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
  return YES;
}
@end

int main(void) {
  @autoreleasepool {
    NSApplication *app = NSApplication.sharedApplication;
    [app setActivationPolicy:NSApplicationActivationPolicyRegular];
    __attribute__((objc_precise_lifetime)) GameDelegate *delegate = [GameDelegate new];
    app.delegate = delegate;
    [app run];
  }
  return 0;
}
