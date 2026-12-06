# frozen_string_literal: true

# The SDK as a customer uses it, against a live API: RUNTIME_API_URL, and the key in the file RUNTIME_API_KEY_FILE
# names (never printed). Skipped without one.

require "minitest/autorun"
require_relative "../lib/withruntime"

class LiveTest < Minitest::Test
  KEY = (file = ENV["RUNTIME_API_KEY_FILE"]) && File.read(file).strip.sub(/\ABearer\s+/i, "")

  def runtime
    Withruntime::Runtime.new(api_key: KEY, base_url: ENV["RUNTIME_API_URL"])
  end

  def test_create_exec_get_delete
    skip "no RUNTIME_API_KEY_FILE" unless KEY
    sbx = runtime.sandboxes.create(labels: { "sdk" => "live-test" })
    begin
      r = sbx.exec("echo hello")
      assert_equal [0, "hello"], [r.exit_code, r.stdout.to_s.strip]
      assert_equal sbx.id, runtime.sandboxes.get(sbx.id).id
    ensure
      sbx.delete
    end
  end

  def test_an_error_is_its_familys_class
    skip "no RUNTIME_API_KEY_FILE" unless KEY
    e = assert_raises(Withruntime::ApiError) { runtime.sandboxes.get("sbx_0000000000000000000000000000") }
    assert_equal 404, e.status
  end
end
