import sys,gi
gi.require_version('Gtk','3.0')
from gi.repository import Gtk,GLib
GLib.set_prgname(sys.argv[1])
w=Gtk.Window(title=sys.argv[1]); w.set_default_size(400,300)
if 'max' in sys.argv: w.maximize()
w.connect('destroy',Gtk.main_quit); w.show_all(); Gtk.main()
