require 'json'
package = JSON.parse(File.read(File.join(__dir__, 'package.json')))
Pod::Spec.new do |s|
  s.name = 'ReelsproutOcr'
  s.version = package['version']
  s.summary = package['description']
  s.license = package['license']
  s.homepage = 'https://alxmobileapps.github.io'
  s.author = package['author']
  s.source = { :git => 'https://github.com/alxmobileapps/ReelSprout.git', :tag => s.version.to_s }
  s.source_files = 'ios/Sources/**/*.{swift,h,m}'
  s.ios.deployment_target = '14.0'
  s.dependency 'Capacitor'
  s.frameworks = 'Vision'
  s.swift_version = '5.1'
end
