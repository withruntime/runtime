require_relative "lib/withruntime/version"

Gem::Specification.new do |spec|
  spec.name = "withruntime"
  spec.version = Withruntime::VERSION
  spec.summary = "Runtime Cloud (withruntime.com): a cheaper, faster, and better cloud: app and Postgres hosting, AI agent sandboxes, code interpreters, browsers, desktops and GitHub Actions runners."
  spec.authors = ["Runtime"]
  spec.homepage = "https://withruntime.com"
  spec.license = "Apache-2.0"
  spec.required_ruby_version = ">= 3.2"
  spec.files = Dir["lib/**/*.rb"] + Dir["lib/**/*.sql"] + ["LICENSE", "README.md", "CHANGELOG.md"]
  spec.metadata = {
    "homepage_uri" => "https://withruntime.com",
    "documentation_uri" => "https://withruntime.com/docs",
    "source_code_uri" => "https://github.com/withruntime/runtime/tree/main/sdks/ruby",
    "changelog_uri" => "https://github.com/withruntime/runtime/blob/main/sdks/ruby/CHANGELOG.md"
  }
end
