// 그림에서 인물만 오려 낸다 (맥 내장 Vision). swiftc -O cut.swift -o cut && ./cut 원본.jpg 결과.png ...
import Vision
import CoreImage
import Foundation
let a=CommandLine.arguments
let ctx=CIContext()
for i in stride(from:1,to:a.count,by:2){
 let src=CIImage(contentsOf:URL(fileURLWithPath:a[i]))!
 let h=VNImageRequestHandler(ciImage:src)
 let r=VNGenerateForegroundInstanceMaskRequest()
 do{ try h.perform([r]); guard let o=r.results?.first else{print("none",a[i]);continue}
  let b=try o.generateMaskedImage(ofInstances:o.allInstances,from:h,croppedToInstancesExtent:false)
  let im=CIImage(cvPixelBuffer:b)
  try ctx.writePNGRepresentation(of:im,to:URL(fileURLWithPath:a[i+1]),format:.RGBA8,colorSpace:CGColorSpace(name:CGColorSpace.sRGB)!)
  print("ok",o.allInstances.count,a[i+1]) }catch{print("err",error)}
}
