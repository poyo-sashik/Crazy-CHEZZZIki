#import <WebKit/WebKit.h>
#import <CommonCrypto/CommonDigest.h>

// Only the public release manifest and numbered HTML releases are readable.
// Never expose arbitrary URLs, filesystem operations or native commands to the game.
@interface ChezzUpdates : NSObject <WKScriptMessageHandlerWithReply, NSURLSessionTaskDelegate>
@end

@implementation ChezzUpdates
- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task
    willPerformHTTPRedirection:(NSHTTPURLResponse *)response
    newRequest:(NSURLRequest *)request
    completionHandler:(void (^)(NSURLRequest *))completionHandler {
  completionHandler(nil);
}
- (void)userContentController:(WKUserContentController *)controller
      didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
  if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSString.class]) {
    reply(nil, @"request");
    return;
  }
  NSString *path = message.body;
  if ([message.name isEqualToString:@"chezzHash"]) {
    NSData *data = [path dataUsingEncoding:NSUTF8StringEncoding];
    if (data.length > 2000000) { reply(nil, @"size"); return; }
    unsigned char bytes[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(data.bytes, (CC_LONG)data.length, bytes);
    NSMutableString *digest = [NSMutableString string];
    for (int i = 0; i < CC_SHA256_DIGEST_LENGTH; i++) [digest appendFormat:@"%02x", bytes[i]];
    reply(digest, nil);
    return;
  }
  NSPredicate *release = [NSPredicate predicateWithFormat:@"SELF MATCHES %@",
    @"versions/[0-9]{1,6}[.][0-9]{1,6}[.][0-9]{1,6}/index[.]html"];
  if (![path isEqualToString:@"updates/stable.json"] && ![release evaluateWithObject:path]) {
    reply(nil, @"path");
    return;
  }
  NSString *root = @"https://raw.githubusercontent.com/poyo-sashik/Crazy-CHEZZZIki/main/";
  NSURL *url = [NSURL URLWithString:[root stringByAppendingString:path]];
  NSURLSessionConfiguration *config = NSURLSessionConfiguration.ephemeralSessionConfiguration;
  config.timeoutIntervalForResource = 15;
  config.requestCachePolicy = NSURLRequestReloadIgnoringLocalCacheData;
  NSURLSession *session = [NSURLSession sessionWithConfiguration:config delegate:self
                                                delegateQueue:NSOperationQueue.mainQueue];
  [[session dataTaskWithURL:url completionHandler:^(NSData *data, NSURLResponse *res, NSError *err) {
    if (err || ![res isKindOfClass:NSHTTPURLResponse.class] ||
        ((NSHTTPURLResponse *)res).statusCode != 200 || data.length > 2000000) {
      reply(nil, @"offline");
      return;
    }
    NSString *text = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    reply(text, text ? nil : @"encoding");
  }] resume];
  [session finishTasksAndInvalidate];
}
@end
