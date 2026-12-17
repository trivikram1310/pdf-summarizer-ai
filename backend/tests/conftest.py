import os
import tempfile

os.environ["VOXMIND_DB"] = os.path.join(tempfile.mkdtemp(), "test.db")
